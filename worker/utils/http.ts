/**
 * Worker 统一 HTTP、同源/兼容 CORS、请求体体积限制与 SSE 响应辅助函数
 */

import { AppError, type ErrorCode } from '../types/index';

const DEFAULT_MAX_BODY_BYTES = 64 * 1024;
const LOCAL_ORIGIN_PATTERN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

export function parseAllowedOrigins(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function isLocalOrigin(origin: string): boolean {
  return LOCAL_ORIGIN_PATTERN.test(origin);
}

/**
 * 判断请求 Origin 是否被允许（同源、白名单、或本地测试源）
 */
export function isAllowedOrigin(request: Request, env: Env): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;

  const requestOrigin = new URL(request.url).origin;
  if (origin === requestOrigin) return true;

  if (parseAllowedOrigins(env.ALLOWED_ORIGINS).includes(origin)) {
    return true;
  }

  if (env.TURNSTILE_LOCAL_TEST === 'true' && isLocalOrigin(origin)) {
    return true;
  }

  return false;
}

/**
 * 仅对受信任的跨域请求下发精确 CORS 头（支持携带 Cookie），不再广播 Access-Control-Allow-Origin: *
 */
export function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  if (!origin) return {};

  const requestOrigin = new URL(request.url).origin;
  if (origin === requestOrigin) return {};

  if (!isAllowedOrigin(request, env)) return {};

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

export function corsPreflight(request: Request, env: Env): Response {
  const corsHeaders = buildCorsHeaders(request, env);
  if (request.headers.get('Origin') && Object.keys(corsHeaders).length === 0) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export function jsonSuccess<T>(
  request: Request,
  env: Env,
  payload: T,
  status: number = 200,
  extraHeaders?: HeadersInit
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    ...buildCorsHeaders(request, env),
  });
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((value, key) => headers.append(key, value));
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

export function jsonError(
  request: Request,
  env: Env,
  code: ErrorCode,
  message: string,
  status: number = 400,
  extraHeaders?: HeadersInit
): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    ...buildCorsHeaders(request, env),
  });
  if (extraHeaders) {
    new Headers(extraHeaders).forEach((value, key) => headers.append(key, value));
  }
  return new Response(
    JSON.stringify({
      success: false,
      code,
      error: message,
    }),
    { status, headers }
  );
}

export function sseResponse(
  request: Request,
  env: Env,
  stream: ReadableStream<Uint8Array>
): Response {
  const headers = new Headers({
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
    ...buildCorsHeaders(request, env),
  });
  return new Response(stream, { status: 200, headers });
}

/**
 * 带体积上限的 JSON 请求体读取，防止超大 payload 耗尽 Worker 内存
 */
export async function readJsonBody<T = unknown>(
  request: Request,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES
): Promise<T> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength) {
    const parsedLength = Number(contentLength);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      throw new AppError(
        'PAYLOAD_TOO_LARGE',
        `Request body exceeds maximum size of ${maxBytes} bytes`,
        413
      );
    }
  }

  const reader = request.body?.getReader();
  if (!reader) {
    throw new AppError('INVALID_JSON', 'Request body must be valid JSON', 400);
  }

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;

    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new AppError(
        'PAYLOAD_TOO_LARGE',
        `Request body exceeds maximum size of ${maxBytes} bytes`,
        413
      );
    }
    chunks.push(value);
  }

  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder().decode(merged);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AppError('INVALID_JSON', 'Request body must be valid JSON', 400);
  }
}
