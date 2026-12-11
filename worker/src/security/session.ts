import type { Env } from '../types/index';
import { jsonError, jsonSuccess } from '../utils/http';
import { verifyTurnstileToken } from './turnstile';

const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;
const encoder = new TextEncoder();
const PRODUCTION_ORIGIN = 'https://kashi.kscn.uk';
const LOCAL_TEST_SECRET = '1x0000000000000000000000000000000AA';
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function signingKey(secret: string) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createSession(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  const localTest =
    env.TURNSTILE_LOCAL_TEST === 'true' &&
    env.TURNSTILE_SECRET_KEY === LOCAL_TEST_SECRET &&
    (origin === 'http://localhost:5173' || origin === 'http://127.0.0.1:5173');

  if (
    !origin ||
    (env.TURNSTILE_SECRET_KEY === LOCAL_TEST_SECRET ? !localTest : origin !== PRODUCTION_ORIGIN)
  ) {
    return jsonError('ORIGIN_NOT_ALLOWED', 'Origin is not allowed to verify', 403, NO_STORE_HEADERS);
  }

  if (!env.TURNSTILE_SECRET_KEY || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    return jsonError(
      'VERIFICATION_UNAVAILABLE',
      'Verification service is not configured',
      503,
      NO_STORE_HEADERS
    );
  }

  const ip = request.headers.get('CF-Connecting-IP') || undefined;
  if (!(await env.RATE_LIMITER.limit({ key: `session:${ip || 'unknown'}` })).success) {
    return jsonError('RATE_LIMITED', 'Too many verification attempts', 429, NO_STORE_HEADERS);
  }

  const body = await request.json<{ token?: unknown }>().catch(() => null);
  const token = body?.token;
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return jsonError(
      'MISSING_TURNSTILE_TOKEN',
      'Missing valid Turnstile verification token',
      400,
      NO_STORE_HEADERS
    );
  }

  const result = await verifyTurnstileToken(token, env.TURNSTILE_SECRET_KEY, ip);
  const matches = localTest
    ? result.hostname === 'example.com' && !result.action
    : result.hostname === new URL(origin).hostname && result.action === 'site-entry';

  if (!result.success || !matches) {
    return jsonError('TURNSTILE_FAILED', 'Human verification failed', 403, NO_STORE_HEADERS);
  }

  const payload = `${Date.now() + SESSION_LIFETIME_MS}.${crypto.randomUUID()}`;
  const signature = await crypto.subtle.sign(
    'HMAC',
    await signingKey(env.SESSION_SECRET),
    encoder.encode(payload)
  );
  const session = `${payload}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`;

  return jsonSuccess({ session }, 200, NO_STORE_HEADERS);
}

export async function hasSession(request: Request, env: Env): Promise<boolean> {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) return false;
  const match = request.headers
    .get('Authorization')
    ?.match(/^Bearer (\d{13}\.[a-f0-9-]{36})\.([A-Za-z0-9+/]{43}=)$/);
  if (!match || Number(match[1].split('.')[0]) <= Date.now()) return false;
  const signature = Uint8Array.from(atob(match[2]), (char) => char.charCodeAt(0));
  return crypto.subtle.verify(
    'HMAC',
    await signingKey(env.SESSION_SECRET),
    signature,
    encoder.encode(match[1])
  );
}
