/**
 * Emoji 增强业务处理器
 *
 * 负责协调校验、Prompt 构建和 API 调用等业务逻辑
 */

import { AppError, type EnhanceResponse, type Env } from '../types/index';
import { validateEnhanceRequest } from '../utils/validator';
import { buildMessages } from '../prompt/base';
import { callDeepSeekAPI } from '../llm/deepseek';

export interface EnhanceHandlerResult {
  status: number;
  body: EnhanceResponse;
}

/**
 * 处理文本 emoji 增强请求
 */
export async function handleEnhanceRequest(
  data: unknown,
  env: Env
): Promise<EnhanceHandlerResult> {
  try {
    const validation = validateEnhanceRequest(data);
    if (!validation.isValid) {
      return {
        status: validation.error.statusCode,
        body: {
          success: false,
          code: validation.error.code,
          error: validation.error.message,
        },
      };
    }

    const { text, style } = validation.data;

    if (!env.DEEPSEEK_API_KEY) {
      console.error('Missing required environment variable: DEEPSEEK_API_KEY');
      return {
        status: 500,
        body: {
          success: false,
          code: 'MISSING_API_KEY',
          error: 'Server configuration error',
        },
      };
    }

    const messages = buildMessages(text, style);
    const enhancedText = await callDeepSeekAPI(messages, env.DEEPSEEK_API_KEY, style);

    return {
      status: 200,
      body: {
        success: true,
        data: enhancedText,
      },
    };
  } catch (error) {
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

    console.error('Unhandled error in handleEnhanceRequest:', error);
    return {
      status: 500,
      body: {
        success: false,
        code: 'INTERNAL_ERROR',
        error: 'Internal server error',
      },
    };
  }
}
