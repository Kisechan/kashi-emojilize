/**
 * Cloudflare Worker 入口点
 *
 * Emoji 增强后端 API 网关：负责进站人机验证会话、限流与 DeepSeek API 转发
 */

import type { Env } from './types/index';
import { handleEnhanceRequest } from './handlers/enhance';
import { createSession, hasSession } from './security/session';
import { CORS_HEADERS, corsPreflight, jsonError, jsonSuccess } from './utils/http';

async function handleEnhanceRoute(request: Request, env: Env): Promise<Response> {
  try {
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success: rateLimitOk } = await env.RATE_LIMITER.limit({
      key: `enhance:${clientIp}`,
    });
    if (!rateLimitOk) {
      return jsonError('RATE_LIMITED', 'Too many requests, please try again later', 429);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('INVALID_JSON', 'Request body must be valid JSON', 400);
    }

    const result = await handleEnhanceRequest(body, env);
    return jsonSuccess(result.body, result.status);
  } catch (error) {
    console.error('Error handling /enhance request:', error);
    return jsonError('INTERNAL_ERROR', 'Internal server error', 500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const { method } = request;

    if (method === 'OPTIONS') {
      return corsPreflight();
    }

    if (pathname === '/health' || pathname === '/') {
      if (method === 'GET') {
        return jsonSuccess({ status: 'ok', service: 'emoji-enhance-worker' });
      }
      return jsonError('METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    if (pathname === '/session') {
      if (method === 'GET') {
        return new Response(null, {
          status: (await hasSession(request, env)) ? 204 : 401,
          headers: {
            ...CORS_HEADERS,
            'Cache-Control': 'no-store',
          },
        });
      }
      if (method === 'POST') {
        return createSession(request, env);
      }
      return jsonError('METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    if (pathname === '/enhance') {
      if (method === 'POST') {
        if (!(await hasSession(request, env))) {
          return jsonError('SESSION_REQUIRED', 'Human verification required', 401);
        }
        return handleEnhanceRoute(request, env);
      }
      return jsonError('METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    return jsonError('NOT_FOUND', 'Not Found', 404);
  },
} satisfies ExportedHandler<Env>;
