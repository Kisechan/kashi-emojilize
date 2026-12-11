/**
 * Worker 统一 HTTP / CORS 响应辅助函数
 */

import type { ErrorCode } from '../types/index';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function corsPreflight(): Response {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export function jsonSuccess<T>(
  payload: T,
  status: number = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

export function jsonError(
  code: ErrorCode,
  message: string,
  status: number = 400,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(
    JSON.stringify({
      success: false,
      code,
      error: message,
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...CORS_HEADERS,
        ...extraHeaders,
      },
    }
  );
}
