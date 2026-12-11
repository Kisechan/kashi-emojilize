import { createExecutionContext, env, fetchMock } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';

const testEnv = {
  ...env,
  DEEPSEEK_API_KEY: 'mock-deepseek-key',
  SESSION_SECRET: 'independent-session-key-for-unit-tests',
  TURNSTILE_SECRET_KEY: 'mock-turnstile-key',
};
const origin = 'https://kashi.kscn.uk';

function request(path: string, init?: RequestInit) {
  return worker.fetch(
    new Request('https://kashi-emojilize-api.kscn.uk' + path, init),
    testEnv,
    createExecutionContext()
  );
}

function siteverify(result: object) {
  fetchMock
    .get('https://challenges.cloudflare.com')
    .intercept({ path: '/turnstile/v0/siteverify', method: 'POST' })
    .reply(200, JSON.stringify(result));
}

function mockDeepSeek(status: number, body: object | string) {
  fetchMock
    .get('https://api.deepseek.com')
    .intercept({ path: '/chat/completions', method: 'POST' })
    .reply(status, typeof body === 'string' ? body : JSON.stringify(body));
}

function exchange(customOrigin = origin) {
  return request('/session', {
    method: 'POST',
    headers: { Origin: customOrigin },
    body: JSON.stringify({ token: 'example-token' }),
  });
}

async function getValidSessionHeaders() {
  siteverify({ success: true, hostname: 'kashi.kscn.uk', action: 'site-entry' });
  const res = await exchange();
  expect(res.status).toBe(200);
  const { session } = await res.json<{ session: string }>();
  return { Authorization: 'Bearer ' + session, session };
}

describe('worker gateway and verification', () => {
  beforeEach(() => {
    fetchMock.activate();
    fetchMock.disableNetConnect();
  });

  afterEach(() => {
    fetchMock.assertNoPendingInterceptors();
    fetchMock.deactivate();
  });

  it('serves health endpoint and CORS preflight', async () => {
    const health = await request('/health');
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ status: 'ok' });

    const preflight = await request('/enhance', { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('uses one verified token to authorize multiple requests and rejects tampered or expired sessions', async () => {
    const { Authorization, session } = await getValidSessionHeaders();
    const headers = { Authorization };

    expect((await request('/session', { headers })).status).toBe(204);

    for (let i = 0; i < 2; i++) {
      const response = await request('/enhance', { method: 'POST', headers, body: '{}' });
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ success: false, code: 'MISSING_TEXT' });
    }

    const unauth = await request('/enhance', { method: 'POST' });
    expect(unauth.status).toBe(401);
    expect(await unauth.json()).toMatchObject({ success: false, code: 'SESSION_REQUIRED' });

    const [, nonce, signature] = session.split('.');
    const altered = `${Date.now() + 10_000_000}.${nonce}.${signature}`;
    expect((await request('/session', { headers: { Authorization: 'Bearer ' + altered } })).status).toBe(401);

    const clock = vi.spyOn(Date, 'now').mockReturnValue(Number(session.split('.')[0]) + 1);
    try {
      expect((await request('/session', { headers })).status).toBe(401);
    } finally {
      clock.mockRestore();
    }

    siteverify({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    const failed = await exchange();
    expect(failed.status).toBe(403);
    expect(await failed.json()).toMatchObject({ success: false, code: 'TURNSTILE_FAILED' });
  });

  it.each([
    { success: true, hostname: 'example.com', action: 'site-entry' },
    { success: true, hostname: 'kashi.kscn.uk', action: 'other-action' },
  ])('rejects mismatched Turnstile claims: %j', async (claims) => {
    siteverify(claims);
    const res = await exchange();
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ success: false, code: 'TURNSTILE_FAILED' });
  });

  it('rejects disallowed origins with ORIGIN_NOT_ALLOWED', async () => {
    const res = await exchange('https://evil.example.com');
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ success: false, code: 'ORIGIN_NOT_ALLOWED' });
  });

  it('validates enhance request payload and returns structured error codes', async () => {
    const { Authorization } = await getValidSessionHeaders();
    const headers = { Authorization, 'Content-Type': 'application/json' };

    const invalidJson = await request('/enhance', { method: 'POST', headers, body: 'not-json' });
    expect(invalidJson.status).toBe(400);
    expect(await invalidJson.json()).toMatchObject({ code: 'INVALID_JSON' });

    const emptyText = await request('/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: '   ' }),
    });
    expect(emptyText.status).toBe(400);
    expect(await emptyText.json()).toMatchObject({ code: 'EMPTY_TEXT' });

    const invalidStyle = await request('/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'hello', style: 'unknown-style' }),
    });
    expect(invalidStyle.status).toBe(400);
    expect(await invalidStyle.json()).toMatchObject({ code: 'INVALID_STYLE' });

    const tooLong = await request('/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'a'.repeat(5001) }),
    });
    expect(tooLong.status).toBe(400);
    expect(await tooLong.json()).toMatchObject({ code: 'TEXT_TOO_LONG' });
  });

  it('forwards valid enhance requests to DeepSeek and maps upstream errors', async () => {
    const { Authorization } = await getValidSessionHeaders();
    const headers = { Authorization, 'Content-Type': 'application/json' };

    mockDeepSeek(200, {
      id: 'chatcmpl-1',
      object: 'chat.completion',
      created: 1700000000,
      model: 'deepseek-v4-flash',
      choices: [
        {
          message: { role: 'assistant', content: '晴れた☀️雲🌥️を見ていた👀' },
          finish_reason: 'stop',
        },
      ],
      usage: { prompt_tokens: 10, completion_tokens: 10, total_tokens: 20 },
    });

    const okRes = await request('/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: '晴れた雲を見ていた', style: 'enhanced' }),
    });
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({
      success: true,
      data: '晴れた☀️雲🌥️を見ていた👀',
    });

    mockDeepSeek(429, 'rate limited');
    const rateLimited = await request('/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'test' }),
    });
    expect(rateLimited.status).toBe(503);
    expect(await rateLimited.json()).toMatchObject({
      success: false,
      code: 'DEEPSEEK_RATE_LIMITED',
    });
  });
});
