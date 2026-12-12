/**
 * 前后端共享契约类型与错误码定义
 */

export const VALID_STYLES = ['restrained', 'enhanced', 'symmetric'] as const;
export type StyleType = (typeof VALID_STYLES)[number];
export const DEFAULT_STYLE: StyleType = 'enhanced';

export const IGNORE_MODE_IDS = ['none', 'odd', 'even'] as const;
export type IgnoreModeId = (typeof IGNORE_MODE_IDS)[number];

export type ErrorCode =
  | 'METHOD_NOT_ALLOWED'
  | 'NOT_FOUND'
  | 'INVALID_JSON'
  | 'PAYLOAD_TOO_LARGE'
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
  stream?: boolean;
}

export interface ValidatedEnhanceRequest {
  text: string;
  style: StyleType;
  stream: boolean;
}

export interface EnhanceResponse {
  success: boolean;
  data?: string;
  error?: string;
  code?: ErrorCode;
}

export interface SessionResponse {
  authenticated?: boolean;
  expiresAt?: number;
  session?: string;
  error?: string;
  code?: ErrorCode | string;
}

/**
 * SSE 流式响应事件载荷
 */
export type EnhanceStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; data: string }
  | { type: 'error'; code: ErrorCode; error: string };
