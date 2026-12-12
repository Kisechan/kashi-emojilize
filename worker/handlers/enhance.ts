/**
 * Emoji 增强业务处理器
 *
 * 负责协调校验、Prompt 构建和 API 调用（标准 JSON 与 SSE 流式）
 */

import { AppError, type EnhanceResponse } from '../types/index';
import { validateEnhanceRequest } from '../utils/validator';
import { buildMessages } from '../prompt/base';
import { callDeepSeekAPI, streamDeepSeekAPI } from '../llm/deepseek';
import { logError } from '../utils/logger';

export interface EnhanceHandlerResult {
  status: number;
  body: EnhanceResponse;
}

export type EnhanceStreamHandlerResult =
  | { status: 200; stream: ReadableStream<Uint8Array> }
  | { status: number; body: EnhanceResponse };

function mapErrorResult(error: unknown): EnhanceHandlerResult {
  if (error instanceof AppError) {
    return {
      status: error.statusCode,
      body: {
        success: false,
        code: error.code,
        error: error.message,
      },
    };
  }

  logError('enhance_unhandled_error', error);
  return {
    status: 500,
    body: {
      success: false,
      code: 'INTERNAL_ERROR',
      error: 'Internal server error',
    },
  };
}

/**
 * 处理文本 emoji 增强请求（JSON 响应）
 */
export async function handleEnhanceRequest(
  data: unknown,
  env: Env
): Promise<EnhanceHandlerResult> {
  try {
    const validation = validateEnhanceRequest(data);
    if (!validation.isValid) {
      return mapErrorResult(validation.error);
    }

    if (!env.DEEPSEEK_API_KEY) {
      logError('missing_deepseek_api_key');
      return {
        status: 500,
        body: {
          success: false,
          code: 'MISSING_API_KEY',
          error: 'Server configuration error',
        },
      };
    }

    const { text, style } = validation.data;
    const messages = buildMessages(text, style);
    const enhancedText = await callDeepSeekAPI(messages, env, style);

    return {
      status: 200,
      body: {
        success: true,
        data: enhancedText,
      },
    };
  } catch (error) {
    return mapErrorResult(error);
  }
}

/**
 * 处理文本 emoji 增强请求（SSE 流式响应）
 */
export async function handleEnhanceStreamRequest(
  data: unknown,
  env: Env
): Promise<EnhanceStreamHandlerResult> {
  try {
    const validation = validateEnhanceRequest(data);
    if (!validation.isValid) {
      return mapErrorResult(validation.error);
    }

    if (!env.DEEPSEEK_API_KEY) {
      logError('missing_deepseek_api_key');
      return {
        status: 500,
        body: {
          success: false,
          code: 'MISSING_API_KEY',
          error: 'Server configuration error',
        },
      };
    }

    const { text, style } = validation.data;
    const messages = buildMessages(text, style);
    const stream = await streamDeepSeekAPI(messages, env, style);

    return { status: 200, stream };
  } catch (error) {
    return mapErrorResult(error);
  }
}
