/**
 * Cloudflare Worker 入口点（Workers Static Assets + API 网关）
 *
 * 统一承载 /api/* 路由，并向下兼容旧 API 路径 (/health, /session, /enhance)
 */

import { AppError } from './types/index';
import { handleEnhanceRequest, handleEnhanceStreamRequest } from './handlers/enhance';
import { createSession, getSession, hasSession } from './security/session';
import {
  corsPreflight,
  jsonError,
  jsonSuccess,
  readJsonBody,
  sseResponse,
} from './utils/http';
import { logError } from './utils/logger';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };
const MAX_ENHANCE_BODY_BYTES = 64 * 1024;

function normalizeApiPath(pathname: string): string {
  if (pathname.startsWith('/api/')) {
    return pathname.slice(4);
  }
  return pathname;
}

async function handleEnhanceRoute(request: Request, env: Env): Promise<Response> {
  try {
    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success: rateLimitOk } = await env.RATE_LIMITER.limit({
      key: `enhance:${clientIp}`,
    });
    if (!rateLimitOk) {
      return jsonError(request, env, 'RATE_LIMITED', 'Too many requests, please try again later', 429);
    }

    let body: unknown;
    try {
      body = await readJsonBody(request, MAX_ENHANCE_BODY_BYTES);
    } catch (error) {
      if (error instanceof AppError) {
        return jsonError(request, env, error.code, error.message, error.statusCode);
      }
      return jsonError(request, env, 'INVALID_JSON', 'Request body must be valid JSON', 400);
    }

    const wantsStream =
      request.headers.get('Accept')?.includes('text/event-stream') ||
      (typeof body === 'object' && body !== null && (body as Record<string, unknown>).stream === true);

    if (wantsStream) {
      const result = await handleEnhanceStreamRequest(body, env);
      if ('stream' in result) {
        return sseResponse(request, env, result.stream);
      }
      return jsonSuccess(request, env, result.body, result.status);
    }

    const result = await handleEnhanceRequest(body, env);
    return jsonSuccess(request, env, result.body, result.status);
  } catch (error) {
    logError('enhance_route_failed', error);
    return jsonError(request, env, 'INTERNAL_ERROR', 'Internal server error', 500);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const { method } = request;
    const route = normalizeApiPath(pathname);

    if (method === 'OPTIONS') {
      return corsPreflight(request, env);
    }

    if (route === '/health') {
      if (method === 'GET') {
        return jsonSuccess(request, env, {
          status: 'ok',
          service: 'kashi-emojilize-worker',
        });
      }
      return jsonError(request, env, 'METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    if (route === '/session') {
      if (method === 'GET') {
        const session = await getSession(request, env);
        if (!session.valid) {
          return jsonError(
            request,
            env,
            'SESSION_REQUIRED',
            'Human verification required',
            401,
            NO_STORE_HEADERS
          );
        }
        return jsonSuccess(
          request,
          env,
          { authenticated: true, expiresAt: session.expiresAt },
          200,
          NO_STORE_HEADERS
        );
      }
      if (method === 'POST') {
        return createSession(request, env);
      }
      return jsonError(request, env, 'METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    if (route === '/enhance') {
      if (method === 'POST') {
        if (!(await hasSession(request, env))) {
          return jsonError(request, env, 'SESSION_REQUIRED', 'Human verification required', 401);
        }
        return handleEnhanceRoute(request, env);
      }
      return jsonError(request, env, 'METHOD_NOT_ALLOWED', 'Method not allowed', 405);
    }

    return jsonError(request, env, 'NOT_FOUND', 'Not Found', 404);
  },
} satisfies ExportedHandler<Env>;
