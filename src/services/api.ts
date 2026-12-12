/**
 * API 服务层
 *
 * 默认通过同源 /api/* 与 Cloudflare Worker 通信（自动携带 HttpOnly Cookie），
 * 支持 SSE 流式输出并在需要时向下兼容 JSON 响应。
 */

import type {
  ApiError,
  EnhanceRequest,
  EnhanceResponse,
  EnhanceStreamEvent,
  SessionResponse,
  StyleId,
} from '../types/index';

const DEV_MOCK_API =
  import.meta.env.DEV && import.meta.env.VITE_MOCK_API === 'true';

function buildApiUrl(endpoint: '/session' | '/enhance' | '/health'): string {
  const customBase = import.meta.env.VITE_WORKER_API_BASE_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, '')}/api${endpoint}`;
  }
  return `/api${endpoint}`;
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

export interface SessionStatus {
  authenticated: boolean;
  expiresAt?: number;
}

export async function openSession(token: string): Promise<SessionStatus> {
  try {
    const response = await fetch(buildApiUrl('/session'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = (await response.json().catch(() => ({}))) as SessionResponse;
    if (!response.ok || (!data.authenticated && !data.session)) {
      throw createApiError(
        data.code || 'TURNSTILE_FAILED',
        data.error || `HTTP ${response.status}`,
        response.status
      );
    }

    return {
      authenticated: true,
      expiresAt: data.expiresAt,
    };
  } catch (error) {
    throw normalizeNetworkError(error);
  }
}

export async function checkSession(): Promise<SessionStatus> {
  const response = await fetch(buildApiUrl('/session'), {
    credentials: 'include',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    return { authenticated: false };
  }
  const data = (await response.json().catch(() => ({}))) as SessionResponse;
  return {
    authenticated: true,
    expiresAt: data.expiresAt,
  };
}

export interface EnhanceOptions {
  onDelta?: (chunk: string, accumulated: string) => void;
}

async function readSseEnhanceStream(
  response: Response,
  onDelta?: (chunk: string, accumulated: string) => void
): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) {
    throw createApiError('EMPTY_RESPONSE', 'Empty stream response', 500);
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  let finalData: string | null = null;

  const handleLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || !line.startsWith('data:')) return;
    const payload = line.slice(5).trim();
    if (!payload) return;

    const event = JSON.parse(payload) as EnhanceStreamEvent;
    if (event.type === 'delta') {
      accumulated += event.text;
      onDelta?.(event.text, accumulated);
    } else if (event.type === 'done') {
      finalData = event.data;
    } else if (event.type === 'error') {
      throw createApiError(event.code || 'ENHANCE_FAILED', event.error || 'Enhancement failed', 502);
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        handleLine(line);
      }
    }
    if (buffer.trim()) {
      handleLine(buffer);
    }
  } finally {
    reader.releaseLock();
  }

  const result = finalData ?? accumulated;
  if (!result) {
    throw createApiError('EMPTY_RESPONSE', 'Empty response data', 500);
  }
  return result;
}

export async function enhanceText(
  text: string,
  style: StyleId,
  options: EnhanceOptions = {}
): Promise<string> {
  if (DEV_MOCK_API) {
    const full = buildMockEnhancedText(text, style);
    let accumulated = '';
    for (const line of full.split('\n')) {
      await new Promise((resolve) => setTimeout(resolve, 60));
      const chunk = accumulated ? `\n${line}` : line;
      accumulated += chunk;
      options.onDelta?.(chunk, accumulated);
    }
    return full;
  }

  const url = buildApiUrl('/enhance');

  try {
    const request: EnhanceRequest = { text, style, stream: true };
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(55_000),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as EnhanceResponse | null;
      throw createApiError(
        data?.code || (response.status === 401 ? 'SESSION_REQUIRED' : 'API_ERROR'),
        data?.error || `API request failed (${response.status})`,
        response.status
      );
    }

    const contentType = response.headers.get('Content-Type') || '';
    if (contentType.includes('text/event-stream')) {
      return await readSseEnhanceStream(response, options.onDelta);
    }

    const data = (await response.json().catch(() => null)) as EnhanceResponse | null;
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
