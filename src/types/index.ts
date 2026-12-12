/**
 * 前端共享类型定义（业务契约统一从 shared/types.ts 复用）
 */

export {
  IGNORE_MODE_IDS,
  VALID_STYLES as STYLE_IDS,
  type EnhanceRequest,
  type EnhanceResponse,
  type EnhanceStreamEvent,
  type IgnoreModeId,
  type SessionResponse,
  type StyleType as StyleId,
} from '../../shared/types';

export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}
