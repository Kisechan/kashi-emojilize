/**
 * API 服务层
 *
 * 所有与 Cloudflare Worker 后端的通信在此集中处理，并统一抛出带结构化 code 的 ApiError
 */

import type {
  ApiError,
  EnhanceRequest,
  EnhanceResponse,
  SessionResponse,
  StyleId,
} from '../types/index';

const DEV_MOCK_API =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_API === 'true';

function getApiBaseUrl(): string {
  const url = import.meta.env.VITE_WORKER_API_BASE_URL || 'http://localhost:8787';
  return url.replace(/\/$/, '');
}

function buildMockEnhancedText(text: string, style: StyleId): string {
  const lines = text.split(/\r?\n/);
  const pools: Record<StyleId, string[]> = {
    restrained: ['✨', '🌸', '☺️', '🫧', '💫', '🍃'],
    enhanced: ['👁️', '💥', '😭', '💔', '😱', '🔥', '⚡', '💧'],
    symmetric: ['🌙', '✨', '💔', '🌌', '🎵', '💫'],
  };
  const pool = pools[style];

  return lines
    .map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      const emojiA = pool[index % pool.length];
      const emojiB = pool[(index + 2) % pool.length];

      if (style === 'symmetric') {
        return `${emojiA}${trimmed}${emojiA}`;
      }
      if (style === 'enhanced') {
        const mid = Math.max(1, Math.floor(trimmed.length / 2));
        return `${trimmed.slice(0, mid)}${emojiA}${trimmed.slice(mid)}${emojiB}`;
      }
      return `${trimmed}${emojiA}`;
    })
    .join('\n');
}

export function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'statusCode' in error &&
    'message' in error
  );
}

function createApiError(code: string, message: string, statusCode: number): ApiError {
  return { code, message, statusCode };
}

function normalizeNetworkError(error: unknown): ApiError {
  if (isApiError(error)) return error;
  if (error instanceof DOMException && error.name === 'TimeoutError') {
    return createApiError('REQUEST_TIMEOUT', 'Request timed out', 408);
  }
  if (error instanceof SyntaxError) {
    return createApiError('INVALID_RESPONSE_FORMAT', 'Invalid response format', 500);
  }
  if (error instanceof TypeError) {
    return createApiError('NETWORK_ERROR', 'Network connection failed', 0);
  }
  return createApiError('UNKNOWN_ERROR', 'Unknown error occurred', 500);
}

export async function openSession(token: string): Promise<string> {
  try {
    const response = await fetch(`${getApiBaseUrl()}/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = (await response.json().catch(() => ({}))) as SessionResponse;
    if (!response.ok || !data.session) {
      throw createApiError(
        data.code || 'TURNSTILE_FAILED',
        data.error || `HTTP ${response.status}`,
        response.status
      );
    }

    return data.session;
  } catch (error) {
    throw normalizeNetworkError(error);
  }
}

export async function checkSession(session: string): Promise<boolean> {
  const response = await fetch(`${getApiBaseUrl()}/session`, {
    headers: { Authorization: `Bearer ${session}` },
    signal: AbortSignal.timeout(10_000),
  });
  return response.ok;
}

export async function enhanceText(
  text: string,
  style: StyleId,
  session: string
): Promise<string> {
  if (DEV_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return buildMockEnhancedText(text, style);
  }

  const url = `${getApiBaseUrl()}/enhance`;

  try {
    const request: EnhanceRequest = { text, style };
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session}`,
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(50_000),
    });

    const data = (await response.json().catch(() => null)) as EnhanceResponse | null;

    if (!response.ok) {
      throw createApiError(
        data?.code || (response.status === 401 ? 'SESSION_REQUIRED' : 'API_ERROR'),
        data?.error || `API request failed (${response.status})`,
        response.status
      );
    }

    if (!data) {
      throw createApiError('INVALID_RESPONSE_FORMAT', 'Invalid JSON response', 500);
    }

    if (!data.success) {
      throw createApiError(
        data.code || 'ENHANCE_FAILED',
        data.error || 'Enhancement failed',
        400
      );
    }

    if (!data.data) {
      throw createApiError('EMPTY_RESPONSE', 'Empty response data', 500);
    }

    return data.data;
  } catch (error) {
    throw normalizeNetworkError(error);
  }
}
