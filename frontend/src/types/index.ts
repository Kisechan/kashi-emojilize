/**
 * 前端共享类型定义
 */

export const STYLE_IDS = ['restrained', 'enhanced', 'symmetric'] as const;
export type StyleId = (typeof STYLE_IDS)[number];

export const IGNORE_MODE_IDS = ['none', 'odd', 'even'] as const;
export type IgnoreModeId = (typeof IGNORE_MODE_IDS)[number];

export interface EnhanceRequest {
  text: string;
  style?: StyleId;
}

export interface EnhanceResponse {
  success: boolean;
  data?: string;
  error?: string;
  code?: string;
}

export interface SessionResponse {
  session?: string;
  error?: string;
  code?: string;
}

export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}
