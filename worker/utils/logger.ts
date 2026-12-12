/**
 * 结构化 JSON 日志辅助模块
 * 配合 Cloudflare Workers Logs & Traces 实现可检索观测
 */

type LogFields = Record<string, unknown>;

export function logInfo(event: string, fields: LogFields = {}): void {
  console.log(JSON.stringify({ level: 'info', event, ...fields }));
}

export function logWarn(event: string, fields: LogFields = {}): void {
  console.warn(JSON.stringify({ level: 'warn', event, ...fields }));
}

export function logError(event: string, error?: unknown, fields: LogFields = {}): void {
  const errorDetail =
    error instanceof Error
      ? { errorName: error.name, errorMessage: error.message }
      : error !== undefined
        ? { errorMessage: String(error) }
        : {};
  console.error(JSON.stringify({ level: 'error', event, ...errorDetail, ...fields }));
}
