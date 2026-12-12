/**
 * DeepSeek API 调用模块
 *
 * 支持直连 DeepSeek API 或经由 Cloudflare AI Gateway 转发（缓存/观测/回退）
 * 同时支持标准 JSON 响应与 SSE 流式响应
 */

import {
  AppError,
  DEFAULT_STYLE,
  type DeepSeekMessage,
  type DeepSeekRequest,
  type DeepSeekResponse,
  type DeepSeekStreamChunk,
  type EnhanceStreamEvent,
  type StyleType,
} from '../types/index';
import { logError, logInfo } from '../utils/logger';

const DEFAULT_DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/chat/completions';
const DEFAULT_DEEPSEEK_MODEL = 'deepseek-v4-flash';
const DEEPSEEK_TIMEOUT_MS = 45_000;

const encoder = new TextEncoder();

/**
 * 解析上游调用地址：配置了 AI_GATEWAY_BASE_URL 时自动走 Cloudflare AI Gateway
 * 例：https://gateway.ai.cloudflare.com/v1/<ACCOUNT_ID>/<GATEWAY_ID>/deepseek
 */
export function resolveDeepSeekEndpoint(env: Pick<Env, 'AI_GATEWAY_BASE_URL'>): string {
  const gatewayBase = env.AI_GATEWAY_BASE_URL?.trim();
  if (!gatewayBase) return DEFAULT_DEEPSEEK_ENDPOINT;
  const clean = gatewayBase.replace(/\/+$/, '');
  return clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`;
}

function getModelParams(style: StyleType) {
  switch (style) {
    case 'restrained':
      return {
        temperature: 1.2,
        top_p: 0.85,
        max_tokens: 2000,
      };
    case 'enhanced':
      return {
        temperature: 1.7,
        top_p: 0.9,
        max_tokens: 2000,
      };
    case 'symmetric':
      return {
        temperature: 1.3,
        top_p: 0.9,
        max_tokens: 2500,
      };
  }
}

function buildUpstreamHeaders(
  env: Pick<Env, 'DEEPSEEK_API_KEY' | 'AI_GATEWAY_BASE_URL' | 'AI_GATEWAY_TOKEN'>
): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${env.DEEPSEEK_API_KEY}`,
  };
  if (env.AI_GATEWAY_BASE_URL && env.AI_GATEWAY_TOKEN) {
    headers['cf-aig-authorization'] = `Bearer ${env.AI_GATEWAY_TOKEN}`;
  }
  return headers;
}

async function throwForUpstreamError(response: Response): Promise<never> {
  const errorText = await response.text().catch(() => '');
  logError('deepseek_upstream_error', undefined, {
    status: response.status,
    bodySnippet: errorText.slice(0, 300),
  });

  if (response.status === 401) {
    throw new AppError('DEEPSEEK_AUTH_FAILED', 'DeepSeek API authentication failed', 500);
  }

  if (response.status === 429) {
    throw new AppError('DEEPSEEK_RATE_LIMITED', 'DeepSeek API rate limit exceeded', 503);
  }

  throw new AppError(
    'DEEPSEEK_API_ERROR',
    `DeepSeek API returned error [${response.status}]`,
    502
  );
}

function mapNetworkError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  if (error instanceof DOMException && error.name === 'TimeoutError') {
    logError('deepseek_timeout', error);
    return new AppError('DEEPSEEK_TIMEOUT', 'DeepSeek API request timed out', 504);
  }

  logError('deepseek_request_failed', error);
  return new AppError('DEEPSEEK_REQUEST_FAILED', 'DeepSeek API request failed', 502);
}

function encodeSseEvent(event: EnhanceStreamEvent): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

/**
 * 调用 DeepSeek API 进行文本增强（非流式）
 */
export async function callDeepSeekAPI(
  messages: DeepSeekMessage[],
  env: Pick<Env, 'DEEPSEEK_API_KEY' | 'DEEPSEEK_MODEL' | 'AI_GATEWAY_BASE_URL' | 'AI_GATEWAY_TOKEN'>,
  style: StyleType = DEFAULT_STYLE
): Promise<string> {
  const startTime = Date.now();
  const endpoint = resolveDeepSeekEndpoint(env);
  const model = env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;

  try {
    const request: DeepSeekRequest = {
      model,
      messages,
      ...getModelParams(style),
      stream: false,
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: buildUpstreamHeaders(env),
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(DEEPSEEK_TIMEOUT_MS),
    });

    if (!response.ok) {
      await throwForUpstreamError(response);
    }

    const data: DeepSeekResponse = await response.json();

    if (!data.choices || data.choices.length === 0) {
      throw new AppError('DEEPSEEK_INVALID_RESPONSE', 'DeepSeek API returned invalid response', 502);
    }

    const enhancedText = data.choices[0].message.content;

    if (!enhancedText || typeof enhancedText !== 'string') {
      throw new AppError('DEEPSEEK_EMPTY_RESPONSE', 'DeepSeek API returned empty response', 502);
    }

    logInfo('deepseek_completed', {
      style,
      model,
      stream: false,
      viaGateway: Boolean(env.AI_GATEWAY_BASE_URL),
      latencyMs: Date.now() - startTime,
    });

    return enhancedText;
  } catch (error) {
    throw mapNetworkError(error);
  }
}

/**
 * 调用 DeepSeek API 进行流式文本增强，将上游 OpenAI 风格 SSE 转为标准应用 SSE 流
 */
export async function streamDeepSeekAPI(
  messages: DeepSeekMessage[],
  env: Pick<Env, 'DEEPSEEK_API_KEY' | 'DEEPSEEK_MODEL' | 'AI_GATEWAY_BASE_URL' | 'AI_GATEWAY_TOKEN'>,
  style: StyleType = DEFAULT_STYLE
): Promise<ReadableStream<Uint8Array>> {
  const startTime = Date.now();
  const endpoint = resolveDeepSeekEndpoint(env);
  const model = env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;

  let response: Response;
  try {
    const request: DeepSeekRequest = {
      model,
      messages,
      ...getModelParams(style),
      stream: true,
    };

    response = await fetch(endpoint, {
      method: 'POST',
      headers: buildUpstreamHeaders(env),
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(DEEPSEEK_TIMEOUT_MS),
    });
  } catch (error) {
    throw mapNetworkError(error);
  }

  if (!response.ok) {
    await throwForUpstreamError(response);
  }

  if (!response.body) {
    throw new AppError('DEEPSEEK_INVALID_RESPONSE', 'DeepSeek API returned empty stream', 502);
  }

  const upstreamReader = response.body.getReader();
  const decoder = new TextDecoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let buffer = '';
      let fullText = '';
      let emittedDone = false;

      const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line || !line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (!payload) return;

        if (payload === '[DONE]') {
          if (!emittedDone) {
            emittedDone = true;
            if (!fullText) {
              controller.enqueue(
                encodeSseEvent({
                  type: 'error',
                  code: 'DEEPSEEK_EMPTY_RESPONSE',
                  error: 'DeepSeek API returned empty response',
                })
              );
            } else {
              controller.enqueue(encodeSseEvent({ type: 'done', data: fullText }));
            }
          }
          return;
        }

        try {
          const parsed = JSON.parse(payload) as DeepSeekStreamChunk;
          const delta = parsed.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            fullText += delta;
            controller.enqueue(encodeSseEvent({ type: 'delta', text: delta }));
          }
        } catch {
          // 忽略非 JSON 心跳或注释行
        }
      };

      try {
        while (true) {
          const { done, value } = await upstreamReader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            processLine(line);
          }
        }

        if (buffer.trim()) {
          processLine(buffer);
        }

        if (!emittedDone) {
          if (!fullText) {
            controller.enqueue(
              encodeSseEvent({
                type: 'error',
                code: 'DEEPSEEK_EMPTY_RESPONSE',
                error: 'DeepSeek API returned empty response',
              })
            );
          } else {
            controller.enqueue(encodeSseEvent({ type: 'done', data: fullText }));
          }
        }

        logInfo('deepseek_completed', {
          style,
          model,
          stream: true,
          viaGateway: Boolean(env.AI_GATEWAY_BASE_URL),
          latencyMs: Date.now() - startTime,
        });
      } catch (error) {
        const mapped = mapNetworkError(error);
        controller.enqueue(
          encodeSseEvent({
            type: 'error',
            code: mapped.code,
            error: mapped.message,
          })
        );
      } finally {
        upstreamReader.releaseLock();
        controller.close();
      }
    },
    async cancel() {
      await upstreamReader.cancel().catch(() => {});
    },
  });
}
