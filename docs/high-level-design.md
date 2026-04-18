# LLM-BYOK High Level Design

## Goal

Every project that integrates LLM has to redo the same work: let users choose a provider, pick a model, enter their API key (BYOK), send that config to the backend, and the backend parses it. This SDK standardizes that layer — **provider/model metadata + config transport convention** — so projects never redo it.

This is a **lightweight standardization SDK**, not an AI API wrapper. It does not call any LLM API.

## Packages

| Package | Purpose |
|---------|---------|
| `@link1987/llm-byok` | Provider/model registry, shared types, request param helpers, CLI build tool. Framework-agnostic. |
| `@link1987/llm-byok-react` | React headless hooks + TailwindCSS UI components for LLM config. |

---

## Registry Data Source

### Problem

LLM providers and models update frequently. Hardcoding static data in the SDK goes stale quickly.

### Solution: models.dev + curated config + build script

Data source: [models.dev](https://models.dev/api.json) — a community-maintained registry with 111 providers, 4188+ models, rich metadata (capabilities, context window, pricing, etc.).

We do **not** use models.dev data directly at runtime. Instead:

1. **SDK maintains a curated config file** (`providers.config.yaml`) — only lists provider and model IDs we support
2. **Build script fetches models.dev** → filters by config → transforms to our schema → generates `registry.json`
3. **Generated `registry.json` is bundled** into the npm package as default data
4. **SDK users can extend** with their own config + the same build tool

### Data flow

```
@link1987/llm-byok repo
━━━━━━━━━━━━━━━━━━━━━━━
providers.config.yaml          ← SDK maintainers curate (only IDs)
       │
       │  pnpm build (fetch models.dev → filter → transform)
       ▼
src/generated/registry.json    ← auto-generated, full metadata
       │
       │  npm publish
       ▼
  bundled in @link1987/llm-byok as default registry


SDK user's repo
━━━━━━━━━━━━━━━
my-providers.config.yaml       ← user custom providers/models
       │
       │  npx llm-byok-build
       │  (fetch models.dev → merge with SDK default)
       ▼
custom-registry.json           ← final = SDK default + user custom
```

### Config file format

Only IDs. All rich metadata (name, capabilities, context window, cost) comes from models.dev automatically.

```yaml
# providers.config.yaml
providers:
  openai:
    models: [gpt-4o, gpt-4o-mini, o1, o1-mini, o3-mini]
  anthropic:
    models: [claude-sonnet-4-20250514, claude-3.5-haiku-20241022]
  google:
    models: [gemini-2.5-pro, gemini-2.5-flash]
  deepseek:
    models: [deepseek-chat, deepseek-reasoner]
  xai:
    models: [grok-3, grok-3-mini]
  moonshotai:
    models: [moonshot-v1-auto, moonshot-v1-8k, moonshot-v1-32k]
  zhipuai:
    models: [glm-4-plus, glm-4-flash]
  minimax:
    models: [MiniMax-Text-01]
  openrouter:
    models: []   # empty = include all models from this provider
```

### Models.dev to our schema mapping

| models.dev field | Our field | Notes |
|---|---|---|
| `id` | `ProviderDef.id` / `ModelDef.id` | |
| `name` | `ProviderDef.name` / `ModelDef.name` | |
| `npm` | `ProviderDef.adapter` | `@ai-sdk/openai` → `"openai"`, `@ai-sdk/anthropic` → `"anthropic"`, `@ai-sdk/openai-compatible` → `"openai-compatible"`, `@ai-sdk/google` → `"google"` |
| `api` | `ProviderDef.apiBase` | Missing for native SDK providers — build script fills defaults |
| `models[id].limit.context` | `ModelDef.contextWindow` | |
| `models[id].limit.output` | `ModelDef.maxOutput` | |
| `models[id].tool_call` | `ModelDef.capabilities` → `"tool_use"` | |
| `models[id].modalities.input` | `ModelDef.capabilities` → `"vision"` | if contains `"image"` |
| `models[id].reasoning` | `ModelDef.capabilities` → `"reasoning"` | |
| `models[id].structured_output` | `ModelDef.capabilities` → `"structured_output"` | |
| `models[id].cost` | `ModelDef.cost` | optional, if user wants to show pricing |

### Build script: llm-byok-build

Provided by `@link1987/llm-byok` as a CLI tool. Used by both SDK maintainers and SDK users.

```bash
# SDK maintainer: generate default registry
pnpm llm-byok-build --config ./providers.config.yaml --output ./src/generated/registry.json

# SDK user: generate custom registry (merged with SDK defaults)
npx llm-byok-build --config ./my-providers.config.yaml --output ./src/custom-registry.json
```

Behavior:
- Fetches `https://models.dev/api.json`
- Reads config file (provider + model IDs)
- Filters models.dev data to only include specified providers/models
- Transforms to `ProviderDef[]` schema
- Merges with SDK default registry (for user mode)
- Caches last fetch locally; uses cache if models.dev is unreachable
- Warns on missing model IDs (not found in models.dev)

### Custom provider not in models.dev

Config file supports full `ProviderDef` inline for providers that models.dev doesn't cover:

```yaml
providers:
  my-company:
    name: "My Company LLM"
    adapter: openai-compatible
    apiBase: "https://llm.my-company.com/v1"
    models:
      - id: my-model-v2
        name: "My Model V2"
```

---

## @link1987/llm-byok

### User API

#### Import

```ts
import {
  createRegistry,
  validateConfig,
  parseLLMParams,
  type ProviderConfig,
  type ProviderDef,
  type ModelDef,
  type LLMRequestParams,
  type Registry,
} from '@link1987/llm-byok'
```

#### createRegistry — the only registry entry

Static data, no async, no network. Three usage modes:

```ts
// 1. Default registry (SDK bundled data)
const registry = createRegistry()

// 2. Fully custom data (no SDK defaults)
const registry = createRegistry({ data: myProviders })

// 3. Merged: SDK defaults + user custom (deep merged)
const registry = createRegistry({ extra: myProviders })
```

All three return the same `Registry` interface:

```ts
registry.providers                        // ProviderDef[]
registry.getProvider('openai')            // ProviderDef | undefined
registry.getModels('openai')              // ModelDef[]
registry.getProviderAndModel('openai', 'gpt-4o')
                                          // { provider, model } | undefined
registry.validateConfig({ provider: 'openai', model: 'gpt-4o', apiKey: '' })
                                          // { valid: false, errors: [...] }

const result = validateConfig({ provider: 'openai', model: 'gpt-4o', apiKey: '' })
// { valid: false, errors: ["apiKey is required"] }
```

Frontend and backend both use these directly. No fetch, no async.

#### createRegistry — extend with custom data

For SDK users who generated a custom registry via `llm-byok-build`:

```ts
import { createRegistry } from '@link1987/llm-byok'
import customData from './custom-registry.json'

const registry = createRegistry({ extra: customData })

registry.providers                       // SDK defaults + user custom (deep merged)
registry.getProvider('openai')           // from SDK default
registry.getProvider('my-company')       // from user custom
registry.getModels('my-company')
registry.getProviderAndModel('my-company', 'my-model-v2')
registry.validateConfig({ ... })
```

`useLLMConfig` also accepts custom registry:

```ts
const { config, providers, models, ... } = useLLMConfig({
  registry,
  initial: { ... },
})
```

#### Request params — config transport convention

Any HTTP request that involves LLM includes a standard `llm` field. Business-specific params live alongside it.

**Frontend: build the request**

```ts
const config: ProviderConfig = {
  provider: 'openai',
  model: 'gpt-4o',
  apiKey: 'sk-xxx',
}

fetch('/api/chat', {
  method: 'POST',
  body: JSON.stringify({
    llm: config,            // ← standardized by this SDK
    messages: [             // ← business-specific
      { role: 'user', content: 'Hello' },
    ],
  }),
})
```

**Backend: extract the llm params**

```ts
import { parseLLMParams } from '@link1987/llm-byok'

app.post('/api/chat', async (req, res) => {
  const llm = parseLLMParams(req.body.llm)
  if (!llm.valid) {
    return res.status(400).json({ error: llm.errors })
  }

  const config: ProviderConfig = llm.config
  // use config with AI SDK (or any library) — application code
})
```

**parseLLMParams**

```ts
function parseLLMParams(
  raw: unknown
): {
  valid: true
  config: ProviderConfig
} | {
  valid: false
  errors: string[]
}
```

Validates that `provider` exists in registry, `model` exists under that provider, and `apiKey` is non-empty.

---

### Types

#### ProviderConfig

The standard config object. Travels as the `llm` field in any HTTP request.

```ts
interface ProviderConfig {
  provider: string       // provider id: "openai"
  model: string          // model id: "gpt-4o"
  apiKey: string         // user's BYOK key (may be empty if server-side key)
  apiBase?: string       // override default base URL
}
```

#### LLMRequestParams

```ts
interface LLMRequestParams<T = Record<string, unknown>> {
  llm: ProviderConfig
  // ... plus any business-specific fields in T
}
```

The `llm` field is the **only thing this SDK standardizes** in HTTP requests.

#### ProviderDef

```ts
interface ProviderDef {
  id: string             // "openai" | "anthropic" | "google" | "deepseek" | ...
  name: string           // display name
  icon?: string          // icon identifier or URL
  adapter: AdapterFamily // "openai" | "anthropic" | "google" | "openai-compatible"
  apiBase: string        // default base URL
  models: ModelDef[]
}
```

#### ModelDef

```ts
interface ModelDef {
  id: string
  name: string
  contextWindow?: number
  maxOutput?: number
  capabilities?: string[]  // ["chat", "vision", "tool_use", "reasoning", "structured_output"]
  cost?: {
    input?: number         // USD per million tokens
    output?: number
  }
}
```

#### AdapterFamily

```ts
type AdapterFamily = 'openai' | 'anthropic' | 'google' | 'openai-compatible'
```

---

## @link1987/llm-byok-react

### User API — Headless Hooks

#### Import

```ts
import { useLLMConfig } from '@link1987/llm-byok-react/headless'
```

#### useLLMConfig

```ts
const {
  config,         // ProviderConfig { provider, model, apiKey, ... }
  setProvider,    // (id: string) => void
  setModel,       // (id: string) => void
  setApiKey,      // (key: string) => void
  setConfig,      // (config: Partial<ProviderConfig>) => void
  providers,      // ProviderDef[] — from registry
  models,         // ModelDef[] — models for current provider
  isValid,        // boolean
  errors,         // string[]
} = useLLMConfig(options?)
```

Options:

```ts
interface UseLLMConfigOptions {
  registry?: Registry         // custom registry (from createRegistry)
  initial?: Partial<ProviderConfig>
  onChange?: (config: ProviderConfig) => void
}
```

#### Example: Client-side BYOK with localStorage

```ts
function MyApp() {
  const { config, setProvider, setModel, setApiKey, providers, models, isValid } = useLLMConfig({
    initial: JSON.parse(localStorage.getItem('llm-config') ?? 'null') ?? undefined,
    onChange: (c) => localStorage.setItem('llm-config', JSON.stringify(c)),
  })

  async function chat(userMessage: string) {
    const res = await fetch('/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        llm: config,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })
    return res.json()
  }
}
```

#### Example: Custom registry

```ts
import { createRegistry } from '@link1987/llm-byok'
import customData from './custom-registry.json'

const registry = createRegistry({ extra: customData })

const { config, providers, models } = useLLMConfig({
  registry,
  initial: { provider: 'my-company', model: 'my-model-v2' },
})
```

#### Example: Server-managed key (no client-side BYOK)

```ts
const { config, setProvider, setModel } = useLLMConfig({
  initial: { provider: 'openai', model: 'gpt-4o' },
})
// config.apiKey is empty — backend injects from env/session
```

---

### User API — UI Components

#### Import

```ts
import {
  LLMConfigPanel,
  ProviderSelector,
  ModelSelector,
  ApiKeyInput,
} from '@link1987/llm-byok-react'
```

#### All-in-one

```tsx
<LLMConfigPanel value={config} onChange={setConfig} />
```

#### Composed

```tsx
<div className="space-y-4">
  <ProviderSelector value={config.provider} onChange={setProvider} providers={providers} />
  <ModelSelector value={config.model} onChange={setModel} models={models} />
  <ApiKeyInput value={config.apiKey} onChange={setApiKey} />
</div>
```

All components accept `className` for TailwindCSS customization.

#### Package exports

```ts
// Headless only — no TailwindCSS dependency
import { useLLMConfig } from '@link1987/llm-byok-react/headless'

// Full UI components (requires TailwindCSS)
import { LLMConfigPanel } from '@link1987/llm-byok-react'
```

---

## Request Param Convention

### The "llm" field

Every HTTP request body that involves LLM includes a top-level `llm` field of type `ProviderConfig`.

```ts
{
  llm: {
    provider: string
    model: string
    apiKey: string
    apiBase?: string
  },
  // ... any business-specific fields
}
```

### SDK-provided tools

| Tool | Side | Purpose |
|------|------|---------|
| `ProviderConfig` type | Both | Type definition for the `llm` field |
| `LLMRequestParams<T>` type | Both | Generic type for the full request body |
| `createRegistry(options?)` | Both | Create registry instance (default or with custom data) |
| `parseLLMParams(raw)` | Backend | Extract and validate `llm` field from any request body |
| `validateConfig(config)` | Both | Validate a `ProviderConfig` object |
| `useLLMConfig()` hook | Frontend | Manage config state, auto-validates |

### What the SDK does NOT provide

- No HTTP client wrappers (no `fetch`, no `axios`)
- No route handlers, no middleware
- No streaming transport helpers (SSE, WebSocket)

### Backend examples with different frameworks

```ts
// Express
app.post('/api/chat', (req, res) => {
  const llm = parseLLMParams(req.body.llm)
})

// Next.js App Router
export async function POST(req: Request) {
  const body = await req.json()
  const llm = parseLLMParams(body.llm)
}

// Hono
app.post('/api/chat', (c) => {
  const body = await c.req.json()
  const llm = parseLLMParams(body.llm)
})
```

Same `parseLLMParams()` call, any framework.

---

## Key Storage Protocol

No built-in key storage. The `apiKey` field is a plain string. Where it comes from and how it's persisted is entirely the application's responsibility.

### Common Patterns

| Pattern | Frontend | Backend | Security |
|---------|----------|---------|----------|
| **Client-side** | `localStorage` / `sessionStorage`, sends key per request | Stateless | HTTPS only; key visible in DevTools |
| **Server session** | User enters key once | Stores in server session (encrypted) | Key never re-exposed to client JS |
| **Server env** | No BYOK, provider pre-configured | `process.env.OPENAI_API_KEY` | No user key in transit |
| **Encrypted DB** | Key saved via settings API | Encrypt → DB, decrypt on use | Most secure; app manages encryption |

### Security

- Always use HTTPS in production
- Never log API keys server-side
- Never return API keys in API responses

---

## Data Flow

```
┌───────────────┐                ┌───────────────┐
│    Browser     │                │    Backend     │
│                │                │                │
│  useLLMConfig()│                │                │
│  uses registry │                │                │
│  (bundled) ────┤                │                │
│      ↓         │                │                │
│  ProviderConfig│   HTTP POST    │                │
│  { provider,   │ ──────────────►│  parseLLMParams│
│    model,      │   body: {      │  (body.llm)    │
│    apiKey }    │    llm: config,│      ↓         │
│                │    messages,   │  ProviderConfig│
│                │    ...         │      ↓         │
│                │   }            │  use with AI   │
│                │  response /    │  SDK directly  │
│                │  SSE stream    │      ↓         │
│                │ ◄──────────────│  Provider API  │
└───────────────┘                └───────────────┘
```

---

## What's NOT in these packages

| Concern | Who handles it |
|---------|---------------|
| LLM API calls | Application, using AI SDK / any SDK |
| Streaming transport (SSE / WebSocket) | Application |
| Agent loop / workflow | Application |
| Key persistence & encryption | Application |
| HTTP routing / middleware | Application |
| Rate limiting, cost tracking | Application |
| Whether to expose BYOK to end users | Application (SDK user decides) |

---

## Extensibility

| Need | How |
|------|-----|
| New provider in models.dev | Add to `providers.config.yaml`, run `llm-byok-build` |
| New provider not in models.dev | Add full `ProviderDef` inline in config yaml |
| New model | Add model ID to config yaml, run `llm-byok-build` |
| Remove model/provider | Remove from config yaml, run `llm-byok-build` |
| SDK user custom registry | Own config yaml → `npx llm-byok-build` → `createRegistry({ extra })` |
| Non-React frontend | Use `@link1987/llm-byok` types + registry, build own hooks |
| Server-side only (no BYOK) | Use registry + `validateConfig`, hardcode key from env |
| Non-standard request shape | Don't use `parseLLMParams`, use `validateConfig` directly |

---

## Monorepo Structure

```
llm-byok/
├── packages/
│   ├── llm-byok/                      # @link1987/llm-byok
│   │   ├── src/
│   │   │   ├── types.ts                   # ProviderConfig, ProviderDef, ModelDef, ...
│   │   │   ├── registry.ts                # load + query registry
│   │   │   ├── params.ts                  # parseLLMParams, validateConfig
│   │   │   └── generated/
│   │   │       └── registry.json          # auto-generated by build script
│   │   ├── scripts/
│   │   │   └── build-registry.ts          # build script: fetch models.dev → registry.json
│   │   ├── providers.config.yaml          # curated provider/model list (SDK default)
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── llm-byok-react/                # @link1987/llm-byok-react
│       ├── src/
│       │   ├── headless/
│       │   │   └── useLLMConfig.ts
│       │   └── components/
│       │       ├── ProviderSelector.tsx
│       │       ├── ModelSelector.tsx
│       │       ├── ApiKeyInput.tsx
│       │       └── LLMConfigPanel.tsx
│       ├── package.json
│       └── tsconfig.json
├── apps/
│   └── (example apps — dev & testing)
├── docs/
│   └── high-level-design.md
├── pnpm-workspace.yaml
├── .npmrc
├── .gitignore
└── package.json
```
