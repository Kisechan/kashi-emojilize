/**
 * 输入数据校验工具
 */

import {
  AppError,
  DEFAULT_STYLE,
  VALID_STYLES,
  type StyleType,
  type ValidatedEnhanceRequest,
} from '../types/index';

export const MAX_TEXT_LENGTH = 5000;

export type ValidationResult =
  | { isValid: true; data: ValidatedEnhanceRequest }
  | { isValid: false; error: AppError };

function isValidStyle(value: unknown): value is StyleType {
  return typeof value === 'string' && (VALID_STYLES as readonly string[]).includes(value);
}

/**
 * 校验并规范化增强文本请求
 */
export function validateEnhanceRequest(data: unknown): ValidationResult {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      isValid: false,
      error: new AppError('INVALID_REQUEST', 'Request body must be a valid JSON object', 400),
    };
  }

  const obj = data as Record<string, unknown>;

  if (!('text' in obj)) {
    return {
      isValid: false,
      error: new AppError('MISSING_TEXT', 'Missing required field: text', 400),
    };
  }

  const text = obj.text;
  if (typeof text !== 'string') {
    return {
      isValid: false,
      error: new AppError('INVALID_TEXT_TYPE', 'Field "text" must be a string', 400),
    };
  }

  if (text.trim().length === 0) {
    return {
      isValid: false,
      error: new AppError('EMPTY_TEXT', 'Text cannot be empty', 400),
    };
  }

  if (text.length > MAX_TEXT_LENGTH) {
    return {
      isValid: false,
      error: new AppError(
        'TEXT_TOO_LONG',
        `Text exceeds maximum length of ${MAX_TEXT_LENGTH} characters`,
        400
      ),
    };
  }

  let style: StyleType = DEFAULT_STYLE;
  if (obj.style !== undefined) {
    if (!isValidStyle(obj.style)) {
      return {
        isValid: false,
        error: new AppError('INVALID_STYLE', 'Invalid style option', 400),
      };
    }
    style = obj.style;
  }

  const stream = obj.stream === true;

  return {
    isValid: true,
    data: {
      text: text.trim(),
      style,
      stream,
    },
  };
}
