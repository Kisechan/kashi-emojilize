/**
 * Worker 共享类型与错误码定义
 */

export const VALID_STYLES = ['restrained', 'enhanced', 'symmetric'] as const;
export type StyleType = (typeof VALID_STYLES)[number];
export const DEFAULT_STYLE: StyleType = 'enhanced';

export type ErrorCode =
  | 'METHOD_NOT_ALLOWED'
  | 'NOT_FOUND'
  | 'INVALID_JSON'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SESSION_REQUIRED'
  | 'ORIGIN_NOT_ALLOWED'
  | 'VERIFICATION_UNAVAILABLE'
  | 'MISSING_TURNSTILE_TOKEN'
  | 'TURNSTILE_FAILED'
  | 'INVALID_REQUEST'
  | 'MISSING_TEXT'
  | 'INVALID_TEXT_TYPE'
  | 'EMPTY_TEXT'
  | 'TEXT_TOO_LONG'
  | 'INVALID_STYLE'
  | 'MISSING_API_KEY'
  | 'DEEPSEEK_AUTH_FAILED'
  | 'DEEPSEEK_RATE_LIMITED'
  | 'DEEPSEEK_API_ERROR'
  | 'DEEPSEEK_INVALID_RESPONSE'
  | 'DEEPSEEK_EMPTY_RESPONSE'
  | 'DEEPSEEK_REQUEST_FAILED'
  | 'DEEPSEEK_TIMEOUT';

export interface EnhanceRequest {
  text: string;
  style?: StyleType;
}

export interface ValidatedEnhanceRequest {
  text: string;
  style: StyleType;
}

export interface EnhanceResponse {
  success: boolean;
  data?: string;
  error?: string;
  code?: ErrorCode;
}

/**
 * Cloudflare Workers 环境变量与绑定
 */
export interface Env {
  DEEPSEEK_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  SESSION_SECRET: string;
  TURNSTILE_LOCAL_TEST?: string;
  RATE_LIMITER: {
    limit(options: { key: string }): Promise<{ success: boolean }>;
  };
}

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
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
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
