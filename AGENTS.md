# AGENTS.md

## Monorepo

This is a **pnpm monorepo**. Workspaces are defined in `pnpm-workspace.yaml`:

- `apps/*` — Example apps
- `packages/*` — Published libraries

### `packages/llm-byok` — `@link1987/llm-byok`

Provider/model registry + types + request param helpers + CLI build tool. Framework-agnostic.

- `src/types.ts` — 核心类型（ProviderConfig, ProviderDef, ModelDef 等）
- `src/registry.ts` — 默认 registry 查询 + `createRegistry()` 扩展
- `src/params.ts` — `validateConfig()` / `parseLLMParams()` 请求参数校验
- `src/generated/registry.json` — 由 build script 从 models.dev 生成，bundled 进 npm 包
- `scripts/build-registry.ts` — CLI（`llm-byok-build`），fetch models.dev → 按 config 过滤 → 生成 registry.json
- `providers.config.yaml` — SDK 默认的 provider/model ID 列表

### `packages/llm-byok-react` — `@link1987/llm-byok-react`

React headless hooks + TailwindCSS UI components。

- `src/headless/useLLMConfig.ts` — 管理 ProviderConfig 状态的 hook，无 UI 依赖
- `src/components/` — ProviderSelector, ModelSelector, ApiKeyInput, LLMConfigPanel
- 两个导出入口：`@link1987/llm-byok-react/headless`（无 TailwindCSS）和 `@link1987/llm-byok-react`（含 UI）
- peerDependency: `react`, `@link1987/llm-byok`

## AGENTS.md 编写原则
1. 只写已确定的信息 — 未实现的架构、未确认的命令不要写，避免编造
2. 保持简洁 — 只写必要内容，不冗余展开
3. 避免易过时的细节 — 如具体版本号（pnpm v10.32.1）、未稳定的命令，减少后续维护成本
4. 目的是给 agent 提供上下文 — 帮助 AI 快速理解项目结构，而非替代设计文档
