import { AppError } from '../types/index';
import {
  isAllowedOrigin,
  isLocalOrigin,
  jsonError,
  jsonSuccess,
  readJsonBody,
} from '../utils/http';
import { logWarn } from '../utils/logger';
import { verifyTurnstileToken } from './turnstile';

export const SESSION_COOKIE_NAME = 'kashi_session';
const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;
const SESSION_MAX_AGE_SECONDS = Math.floor(SESSION_LIFETIME_MS / 1000);
const LOCAL_TEST_SECRET = '1x0000000000000000000000000000000AA';
const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const encoder = new TextEncoder();

export interface SessionInfo {
  valid: boolean;
  expiresAt?: number;
}

async function signingKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64OrBase64Url(encoded: string): Uint8Array | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const pad = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(pad);
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function parseCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === name) {
      return part.slice(eqIndex + 1).trim();
    }
  }
  return null;
}

function buildSessionCookie(request: Request, token: string): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  const directives = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${SESSION_MAX_AGE_SECONDS}`,
    'SameSite=Lax',
  ];
  if (isHttps) {
    directives.push('Secure');
  }
  return directives.join('; ');
}

function extractSessionToken(request: Request): string | null {
  const cookieToken = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE_NAME);
  if (cookieToken) return cookieToken;

  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim();
  }
  return null;
}

async function verifySessionToken(token: string, secret: string): Promise<SessionInfo> {
  const match = token.match(
    /^(\d{13}\.[a-f0-9-]{36})\.([A-Za-z0-9_-]{43}|[A-Za-z0-9+/]{43}=)$/
  );
  if (!match) return { valid: false };

  const expiresAt = Number(match[1].split('.')[0]);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    return { valid: false };
  }

  const signature = fromBase64OrBase64Url(match[2]);
  if (!signature) return { valid: false };

  const valid = await crypto.subtle.verify(
    'HMAC',
    await signingKey(secret),
    signature,
    encoder.encode(match[1])
  );
  return valid ? { valid: true, expiresAt } : { valid: false };
}

export async function createSession(request: Request, env: Env): Promise<Response> {
  const origin = request.headers.get('Origin');
  const isLocalTest =
    env.TURNSTILE_LOCAL_TEST === 'true' &&
    env.TURNSTILE_SECRET_KEY === LOCAL_TEST_SECRET &&
    origin !== null &&
    isLocalOrigin(origin);

  const originAllowed =
    origin !== null &&
    (env.TURNSTILE_SECRET_KEY === LOCAL_TEST_SECRET
      ? isLocalTest
      : isAllowedOrigin(request, env));

  if (!originAllowed || !origin) {
    logWarn('session_origin_rejected', { origin });
    return jsonError(
      request,
      env,
      'ORIGIN_NOT_ALLOWED',
      'Origin is not allowed to verify',
      403,
      NO_STORE_HEADERS
    );
  }

  if (!env.TURNSTILE_SECRET_KEY || !env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    return jsonError(
      request,
      env,
      'VERIFICATION_UNAVAILABLE',
      'Verification service is not configured',
      503,
      NO_STORE_HEADERS
    );
  }

  const ip = request.headers.get('CF-Connecting-IP') || undefined;
  if (!(await env.RATE_LIMITER.limit({ key: `session:${ip || 'unknown'}` })).success) {
    return jsonError(
      request,
      env,
      'RATE_LIMITED',
      'Too many verification attempts',
      429,
      NO_STORE_HEADERS
    );
  }

  let body: { token?: unknown };
  try {
    body = await readJsonBody<{ token?: unknown }>(request, 8 * 1024);
  } catch (error) {
    if (error instanceof AppError) {
      return jsonError(request, env, error.code, error.message, error.statusCode, NO_STORE_HEADERS);
    }
    return jsonError(
      request,
      env,
      'MISSING_TURNSTILE_TOKEN',
      'Missing valid Turnstile verification token',
      400,
      NO_STORE_HEADERS
    );
  }

  const token = body?.token;
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return jsonError(
      request,
      env,
      'MISSING_TURNSTILE_TOKEN',
      'Missing valid Turnstile verification token',
      400,
      NO_STORE_HEADERS
    );
  }

  const result = await verifyTurnstileToken(token, env.TURNSTILE_SECRET_KEY, ip);
  const matches = isLocalTest
    ? result.hostname === 'example.com' && !result.action
    : result.hostname === new URL(origin).hostname && result.action === 'site-entry';

  if (!result.success || !matches) {
    logWarn('turnstile_verification_failed', {
      errorCode: result.errorCode,
      hostname: result.hostname,
      action: result.action,
    });
    return jsonError(
      request,
      env,
      'TURNSTILE_FAILED',
      'Human verification failed',
      403,
      NO_STORE_HEADERS
    );
  }

  const expiresAt = Date.now() + SESSION_LIFETIME_MS;
  const payload = `${expiresAt}.${crypto.randomUUID()}`;
  const signature = await crypto.subtle.sign(
    'HMAC',
    await signingKey(env.SESSION_SECRET),
    encoder.encode(payload)
  );
  const session = `${payload}.${toBase64Url(new Uint8Array(signature))}`;

  return jsonSuccess(
    request,
    env,
    { authenticated: true, expiresAt, session },
    200,
    {
      ...NO_STORE_HEADERS,
      'Set-Cookie': buildSessionCookie(request, session),
    }
  );
}

export async function getSession(request: Request, env: Env): Promise<SessionInfo> {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
    return { valid: false };
  }
  const token = extractSessionToken(request);
  if (!token) return { valid: false };
  return verifySessionToken(token, env.SESSION_SECRET);
}

export async function hasSession(request: Request, env: Env): Promise<boolean> {
  return (await getSession(request, env)).valid;
}
