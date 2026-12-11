/**
 * DeepSeek API 调用模块
 *
 * 负责与 DeepSeek 大语言模型 API 交互
 * 只使用标准 Fetch API，符合 Cloudflare Workers 运行环境
 */

import {
  AppError,
  DEFAULT_STYLE,
  type DeepSeekMessage,
  type DeepSeekRequest,
  type DeepSeekResponse,
  type StyleType,
} from '../types/index';

const DEEPSEEK_API_BASE = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_TIMEOUT_MS = 45_000;

/**
 * 根据风格获取模型参数配置
 */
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

/**
 * 调用 DeepSeek API 进行文本增强
 */
export async function callDeepSeekAPI(
  messages: DeepSeekMessage[],
  apiKey: string,
  style: StyleType = DEFAULT_STYLE
): Promise<string> {
  try {
    const params = getModelParams(style);
    const request: DeepSeekRequest = {
      model: 'deepseek-v4-flash',
      messages,
      ...params,
    };

    const response = await fetch(DEEPSEEK_API_BASE, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(DEEPSEEK_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`DeepSeek API error [${response.status}]: ${errorText}`);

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

    const data: DeepSeekResponse = await response.json();

    if (!data.choices || data.choices.length === 0) {
      throw new AppError('DEEPSEEK_INVALID_RESPONSE', 'DeepSeek API returned invalid response', 502);
    }

    const enhancedText = data.choices[0].message.content;

    if (!enhancedText || typeof enhancedText !== 'string') {
      throw new AppError('DEEPSEEK_EMPTY_RESPONSE', 'DeepSeek API returned empty response', 502);
    }

    return enhancedText;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'TimeoutError') {
      console.error('DeepSeek API request timed out');
      throw new AppError('DEEPSEEK_TIMEOUT', 'DeepSeek API request timed out', 504);
    }

    console.error('DeepSeek API call failed:', error);
    throw new AppError('DEEPSEEK_REQUEST_FAILED', 'DeepSeek API request failed', 502);
  }
}
