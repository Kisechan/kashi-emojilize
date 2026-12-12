/**
 * Worker 内部类型定义（业务契约统一从 shared/types.ts 复用）
 */

export {
  DEFAULT_STYLE,
  VALID_STYLES,
  type EnhanceRequest,
  type EnhanceResponse,
  type EnhanceStreamEvent,
  type ErrorCode,
  type SessionResponse,
  type StyleType,
  type ValidatedEnhanceRequest,
} from '../../shared/types';

import type { ErrorCode } from '../../shared/types';

/**
 * DeepSeek API 请求/响应类型
 */
export interface DeepSeekMessage {
  role: 'user' | 'system' | 'assistant';
  content: string;
}

export interface DeepSeekRequest {
  model: string;
  messages: DeepSeekMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stream?: boolean;
}

export interface DeepSeekChoice {
  message: DeepSeekMessage;
  finish_reason: string;
}

export interface DeepSeekResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: DeepSeekChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface DeepSeekStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
    finish_reason?: string | null;
  }>;
}

/**
 * 内部结构化错误类型
 */
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'AppError';
  }
}
