import { createExecutionContext, env, fetchMock } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../index';

const baseEnv: Env = {
  ...env,
  DEEPSEEK_API_KEY: 'mock-deepseek-key',
  DEEPSEEK_MODEL: 'deepseek-v4-flash',
  ALLOWED_ORIGINS: 'https://kashi.kscn.uk',
  SESSION_SECRET: 'independent-session-key-for-unit-tests',
  TURNSTILE_SECRET_KEY: 'mock-turnstile-key',
};

const origin = 'https://kashi.kscn.uk';

function request(
  path: string,
  init?: RequestInit,
  options?: { host?: string; customEnv?: Partial<Env> }
) {
  const host = options?.host ?? 'https://kashi.kscn.uk';
  const mergedEnv: Env = { ...baseEnv, ...options?.customEnv };
  return worker.fetch(
    new Request(host + path, init),
    mergedEnv,
    createExecutionContext()
  );
}

function siteverify(result: object) {
  fetchMock
    .get('https://challenges.cloudflare.com')
    .intercept({ path: '/turnstile/v0/siteverify', method: 'POST' })
    .reply(200, JSON.stringify(result));
}

function mockDeepSeek(status: number, body: object | string, headers?: Record<string, string>) {
  fetchMock
    .get('https://api.deepseek.com')
    .intercept({ path: '/chat/completions', method: 'POST' })
    .reply(status, typeof body === 'string' ? body : JSON.stringify(body), { headers });
}

function exchange(path = '/api/session', customOrigin = origin, host?: string) {
  return request(
    path,
    {
      method: 'POST',
      headers: { Origin: customOrigin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: 'example-token' }),
    },
    { host }
  );
}

async function getValidSession() {
  siteverify({ success: true, hostname: 'kashi.kscn.uk', action: 'site-entry' });
  const res = await exchange();
  expect(res.status).toBe(200);
  const setCookie = res.headers.get('Set-Cookie') || '';
  expect(setCookie).toContain('kashi_session=');
  expect(setCookie).toContain('HttpOnly');
  expect(setCookie).toContain('SameSite=Lax');
  expect(setCookie).toContain('Secure');

  const cookiePair = setCookie.split(';')[0];
  const body = await res.json<{ authenticated: boolean; expiresAt: number; session: string }>();
  expect(body.authenticated).toBe(true);
  expect(body.expiresAt).toBeGreaterThan(Date.now());

  return {
    cookie: cookiePair,
    session: body.session,
    expiresAt: body.expiresAt,
  };
}

describe('unified worker gateway, Cookie session, SSE & AI Gateway', () => {
  beforeEach(() => {
    fetchMock.activate();
    fetchMock.disableNetConnect();
  });

  afterEach(() => {
    fetchMock.assertNoPendingInterceptors();
    fetchMock.deactivate();
  });

  it('serves /api/health and legacy /health with strict CORS', async () => {
    const health = await request('/api/health');
    expect(health.status).toBe(200);
    expect(await health.json()).toMatchObject({ status: 'ok' });

    const legacyHealth = await request('/health', undefined, {
      host: 'https://kashi-emojilize-api.kscn.uk',
    });
    expect(legacyHealth.status).toBe(200);

    const allowedPreflight = await request(
      '/enhance',
      { method: 'OPTIONS', headers: { Origin: 'https://kashi.kscn.uk' } },
      { host: 'https://kashi-emojilize-api.kscn.uk' }
    );
    expect(allowedPreflight.status).toBe(204);
    expect(allowedPreflight.headers.get('Access-Control-Allow-Origin')).toBe('https://kashi.kscn.uk');
    expect(allowedPreflight.headers.get('Access-Control-Allow-Credentials')).toBe('true');

    const deniedPreflight = await request(
      '/api/enhance',
      { method: 'OPTIONS', headers: { Origin: 'https://evil.example.com' } }
    );
    expect(deniedPreflight.status).toBe(403);
    expect(deniedPreflight.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });

  it('authorizes requests via HttpOnly Cookie and legacy Bearer, and rejects tampered or expired tokens', async () => {
    const { cookie, session, expiresAt } = await getValidSession();

    const checkViaCookie = await request('/api/session', { headers: { Cookie: cookie } });
    expect(checkViaCookie.status).toBe(200);
    expect(await checkViaCookie.json()).toMatchObject({ authenticated: true, expiresAt });

    const legacyBearer = await request('/enhance', {
      method: 'POST',
      headers: { Authorization: `Bearer ${session}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    expect(legacyBearer.status).toBe(400);
    expect(await legacyBearer.json()).toMatchObject({ success: false, code: 'MISSING_TEXT' });

    const unauth = await request('/api/enhance', { method: 'POST', body: '{}' });
    expect(unauth.status).toBe(401);
    expect(await unauth.json()).toMatchObject({ success: false, code: 'SESSION_REQUIRED' });

    const [, nonce, signature] = session.split('.');
    const altered = `${Date.now() + 10_000_000}.${nonce}.${signature}`;
    expect(
      (await request('/api/session', { headers: { Cookie: `kashi_session=${altered}` } })).status
    ).toBe(401);

    const clock = vi.spyOn(Date, 'now').mockReturnValue(expiresAt + 1);
    try {
      expect((await request('/api/session', { headers: { Cookie: cookie } })).status).toBe(401);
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
    const res = await exchange('/api/session', 'https://evil.example.com');
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ success: false, code: 'ORIGIN_NOT_ALLOWED' });
  });

  it('validates enhance payload and enforces body size limit', async () => {
    const { cookie } = await getValidSession();
    const headers = { Cookie: cookie, 'Content-Type': 'application/json' };

    const invalidJson = await request('/api/enhance', { method: 'POST', headers, body: 'not-json' });
    expect(invalidJson.status).toBe(400);
    expect(await invalidJson.json()).toMatchObject({ code: 'INVALID_JSON' });

    const emptyText = await request('/api/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: '   ' }),
    });
    expect(emptyText.status).toBe(400);
    expect(await emptyText.json()).toMatchObject({ code: 'EMPTY_TEXT' });

    const invalidStyle = await request('/api/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'hello', style: 'unknown-style' }),
    });
    expect(invalidStyle.status).toBe(400);
    expect(await invalidStyle.json()).toMatchObject({ code: 'INVALID_STYLE' });

    const tooLong = await request('/api/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'a'.repeat(5001) }),
    });
    expect(tooLong.status).toBe(400);
    expect(await tooLong.json()).toMatchObject({ code: 'TEXT_TOO_LONG' });

    const oversized = await request('/api/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: 'x'.repeat(70_000) }),
    });
    expect(oversized.status).toBe(413);
    expect(await oversized.json()).toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
  });

  it('forwards JSON enhance requests to DeepSeek and maps upstream errors', async () => {
    const { cookie } = await getValidSession();
    const headers = { Cookie: cookie, 'Content-Type': 'application/json' };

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
    });

    const okRes = await request('/api/enhance', {
      method: 'POST',
      headers,
      body: JSON.stringify({ text: '晴れた雲を見ていた', style: 'enhanced', stream: false }),
    });
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({
      success: true,
      data: '晴れた☀️雲🌥️を見ていた👀',
    });

    mockDeepSeek(429, 'rate limited');
    const rateLimited = await request('/api/enhance', {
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

  it('streams SSE delta and done events when stream=true', async () => {
    const { cookie } = await getValidSession();
    const ssePayload = [
      'data: {"choices":[{"delta":{"content":"晴れた☀️"}}]}',
      '',
      'data: {"choices":[{"delta":{"content":"雲🌥️"}}]}',
      '',
      'data: [DONE]',
      '',
    ].join('\n');

    mockDeepSeek(200, ssePayload, { 'Content-Type': 'text/event-stream' });

    const res = await request('/api/enhance', {
      method: 'POST',
      headers: {
        Cookie: cookie,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ text: '晴れた雲', style: 'enhanced', stream: true }),
    });

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/event-stream');

    const text = await res.text();
    expect(text).toContain('"type":"delta","text":"晴れた☀️"');
    expect(text).toContain('"type":"delta","text":"雲🌥️"');
    expect(text).toContain('"type":"done","data":"晴れた☀️雲🌥️"');
  });

  it('routes DeepSeek requests through Cloudflare AI Gateway when configured', async () => {
    const { cookie } = await getValidSession();

    fetchMock
      .get('https://gateway.ai.cloudflare.com')
      .intercept({
        path: '/v1/acc123/my-gw/deepseek/chat/completions',
        method: 'POST',
        headers: { 'cf-aig-authorization': 'Bearer gw-secret' },
      })
      .reply(
        200,
        JSON.stringify({
          id: 'chatcmpl-gw',
          object: 'chat.completion',
          created: 1700000000,
          model: 'deepseek-v4-flash',
          choices: [{ message: { role: 'assistant', content: '星✨' }, finish_reason: 'stop' }],
        })
      );

    const res = await request(
      '/api/enhance',
      {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '星', style: 'restrained', stream: false }),
      },
      {
        customEnv: {
          AI_GATEWAY_BASE_URL: 'https://gateway.ai.cloudflare.com/v1/acc123/my-gw/deepseek',
          AI_GATEWAY_TOKEN: 'gw-secret',
        },
      }
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true, data: '星✨' });
  });
});
