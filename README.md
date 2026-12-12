# Kashi Emojilize

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vue](https://img.shields.io/badge/Vue-3.5-green?logo=vue.js)](https://vuejs.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-orange?logo=cloudflare)](https://workers.cloudflare.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

为 Vocaloid 歌词自动添加发癫 emoji 的小工具。

在线体验：[https://kashi.kscn.uk](https://kashi.kscn.uk)

## 项目简介

**Kashi Emojilize** 是一款为 **Vocaloid 歌词等各类文案**自动插入 emoji 的工具。通过接入大语言模型 API 智能地将文本转换为充满 emoji 的版本，可以极大地增强内容的趣味性和视觉冲击力。

目前支持三种不同的风格：
- **收敛版**：温和可爱
- **加强版**（默认）：强烈抽象，密集使用 emoji，突出中二的风格
- **对称版**：视觉对称，每行开头结尾都有 emoji

如果对本项目的功能有更好的 idea，欢迎[贡献](#贡献)！

### 架构设计

本项目采用 Cloudflare 现代全栈单 Worker 架构（**Workers Static Assets + `@cloudflare/vite-plugin`**）：

1. **静态前端（Vue 3 + Element Plus 按需引入）**：由 Cloudflare Workers Static Assets 在边缘直接分发（零 Worker 计费），支持 SSE 流式输出实时渲染。
2. **同源 API 网关（`/api/*`）**：通过 `assets.run_worker_first` 将 `/api/*`（以及向下兼容的旧路径 `/health`、`/session`、`/enhance`）路由至 Worker，使用 **Turnstile + `HttpOnly; SameSite=Lax` Cookie 会话** 与 **Rate Limiting** 保护接口。
3. **LLM 推理与可观测性**：默认调用 DeepSeek API（支持 SSE 流式与 JSON），可选配置 **Cloudflare AI Gateway** 实现请求缓存、成本/延迟分析与模型回退，并开启 Workers Logs & Traces 结构化观测。

### 输出文本样例

> *花と水飴、最終電車* - n-buna/初音ミク
>
> ```
> 晴れた☀️雲🌥️を見ていた👀
> 昨日🌙夜空🌟に重ねた青💙を
> 浅く🌫️影⚫に隠れた🚶‍♂️
> 君💔の描いた空🌌が消えない❌
> 忘れたら💭 君👤はいなくなるから🚪
> 揺らいだ🌀昨日📜を思い出せ🤔
> あの夏☀️にいつか🎁届いたのなら📬
> 昨日🌙に遠い🌠 遠い🌠花束💐
> ```

## 快速开始

### 环境要求
- Node.js 22+
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/) / [Cloudflare CLI (`cf`)](https://developers.cloudflare.com/cf/)
- [DeepSeek API Key](https://platform.deepseek.com/api_keys)

### 本地开发

#### 1. 克隆并安装依赖

```bash
git clone https://github.com/kisechan/kashi-emojilize.git
cd kashi-emojilize
npm install
```

#### 2. 配置环境变量

```bash
# 前端公开环境变量（Turnstile Site Key 等）
cp .env.example .env.local

# Worker 本地密钥（DeepSeek API Key、Turnstile Secret Key、SESSION_SECRET 等）
cp .dev.vars.example .dev.vars
```

编辑 `.dev.vars`，填入 `DEEPSEEK_API_KEY` 与 `SESSION_SECRET`（可用 `openssl rand -hex 32` 生成）。

#### 3. 单命令启动全栈开发服务器

```bash
npm run dev
# 访问 http://localhost:5173（前后端与 workerd 运行时同端口热更新）
```

#### 4. 运行测试与类型检查

```bash
npm run cf-typegen   # 根据 wrangler.jsonc 生成 worker-configuration.d.ts
npm run typecheck    # 前后端 TypeScript 检查
npm test -- --run    # 运行 Cloudflare Workers 运行时单元测试
```

#### 使用测试脚本测试 LLM 输出效果

在本地可使用 [`scripts/style-test.ts`](./scripts/style-test.ts) 快速测试三种提示词风格：

```bash
KASHI_TEST_SESSION=<session_token> node --experimental-strip-types scripts/style-test.ts --api=local --style=enhanced
```

## 部署到生产环境

### 1. 登录并配置生产密钥

```bash
npx wrangler login
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put SESSION_SECRET
```

### 2. （可选）接入 Cloudflare AI Gateway

在 Cloudflare Dashboard 创建 AI Gateway 后，可通过 `wrangler.jsonc` 的 `vars` 或 Secret 配置：
- `AI_GATEWAY_BASE_URL`：`https://gateway.ai.cloudflare.com/v1/<ACCOUNT_ID>/<GATEWAY_ID>/deepseek`
- `AI_GATEWAY_TOKEN`（可选，开启 Authenticated Gateway 时通过 `wrangler secret put AI_GATEWAY_TOKEN` 配置）

### 3. 单命令构建并部署全栈 Worker

```bash
npm run deploy
```

部署完成后，访问 `https://kashi.kscn.uk` 即可使用，并通过 `https://kashi.kscn.uk/api/health` 检查服务健康状态。

## 贡献

欢迎提交 Issue 和 Pull Request 来增强本项目！详细的贡献指南请查看 [`CONTRIBUTING.md`](CONTRIBUTING.md)。

## 许可

[MIT](./LICENSE).
