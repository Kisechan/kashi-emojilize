/**
 * Worker 补充密钥与可选变量声明
 * 绑定与 vars 由 `npm run cf-typegen` (`wrangler types`) 自动生成到 worker-configuration.d.ts
 */
interface WorkerSecretsAndOptionalVars {
  DEEPSEEK_API_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  SESSION_SECRET: string;
  TURNSTILE_LOCAL_TEST?: string;
  AI_GATEWAY_BASE_URL?: string;
  AI_GATEWAY_TOKEN?: string;
}

declare namespace Cloudflare {
  interface Env extends WorkerSecretsAndOptionalVars {}
}

interface Env extends WorkerSecretsAndOptionalVars {}
