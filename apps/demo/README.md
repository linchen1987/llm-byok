# Demo App

Next.js demo for `@link1987/llm-byok` + Vercel AI SDK.

## Custom Registry

Demo 在 SDK 默认 provider 之外，通过 `providers.config.yaml` + `llm-byok-build` 添加了自定义 provider。

### providers.config.yaml

```yaml
providers:
  # 不在 models.dev 的 provider — 内联定义
  zenmux:
    name: "Zenmux"
    adapter: openai-compatible
    apiBase: "https://api.zenmux.com/v1"
    models:
      - id: stepfun/step-3.5-flash-free
        name: "StepFun Step 3.5 Flash Free"
        capabilities: [chat]

  # models.dev 中已有 — 只需列 model ID，元数据自动获取
  stepfun:
    models: [step-3.5-flash, step-3.5-flash-2603]
```

### 生成命令

```bash
pnpm build:registry
# 等价于:
# llm-byok-build --config ./providers.config.yaml --output ./app/custom-registry.json
```

`llm-byok-build` 是 `@link1987/llm-byok` 提供的 CLI 工具（通过 npm `bin` 字段注册）。不传 `--merge` 时自动合并 SDK 默认 registry，生成 `app/custom-registry.json`（已 gitignore）。

### 使用

```ts
import { createRegistry } from "@link1987/llm-byok";
import customData from "./custom-registry.json";

const registry = createRegistry({ extra: customData });
// 17 providers: SDK 默认 15 + 自定义 2 (zenmux, stepfun)
```

## Dev

```bash
pnpm dev
```
