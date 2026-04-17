# @link1987/llm-byok

LLM BYOK (Bring Your Own Key) SDK — provider/model registry, shared types, request param helpers.

Registry data is bundled from [models.dev](https://models.dev). Filtered by `providers.config.yaml`.

## Install

```bash
npm install @link1987/llm-byok
```

## Types

### `ProviderConfig`

Core configuration describing "which provider + model + key" to use. This is the **protocol** shared between frontend and backend.

```ts
interface ProviderConfig {
  provider: string;  // provider id, e.g. "openai"
  model: string;     // model id, e.g. "gpt-4o"
  apiKey?: string;   // optional — some providers offer free access
  apiBase?: string;  // override base URL (for openai-compatible)
}
```

### `ProviderDef` / `ModelDef` / `AdapterFamily`

Registry metadata types. `ProviderDef` contains `models: ModelDef[]`, adapter info, and `apiBase`.

### `LLMRequestParams<T>`

Generic type for request bodies that embed a `ProviderConfig` under an `llm` field:

```ts
type LLMRequestParams<T = Record<string, unknown>> = { llm: ProviderConfig } & T;
```

## Registry API

Query the bundled provider/model registry.

```ts
import { providers, getProvider, getModels, getProviderAndModel } from "@link1987/llm-byok";

providers();                                      // ProviderDef[]
getProvider("openai");                             // ProviderDef | undefined
getModels("openai");                               // ModelDef[]
getProviderAndModel("openai", "gpt-4o");           // { provider, model } | undefined
```

### `createRegistry({ extra })`

Extend the default registry with custom providers/models. Models with the same id are merged; providers with the same id are deep-merged.

```ts
import { createRegistry } from "@link1987/llm-byok";

const registry = createRegistry({
  extra: [
    {
      id: "my-ollama",
      name: "My Ollama",
      adapter: "openai-compatible",
      apiBase: "http://localhost:11434/v1",
      models: [{ id: "llama3", name: "Llama 3" }],
    },
  ],
});

registry.getProvider("my-ollama");    // ProviderDef
registry.validateConfig({ ... });      // { valid: true } | { valid: false, errors }
```

## Params API

Validate and parse `ProviderConfig` from raw input. Frontend and backend use the same **flat protocol**:

```json
{ "provider": "openai", "model": "gpt-4o", "apiKey": "sk-...", "messages": [...] }
```

### Backend: `parseProviderConfig(raw)`

Parse a flat request body and extract/validate `ProviderConfig`.

```ts
import { parseProviderConfig } from "@link1987/llm-byok";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = parseProviderConfig(body);

  if (!parsed.valid) {
    return Response.json({ error: parsed.errors.join("; ") }, { status: 400 });
  }

  // parsed.config: ProviderConfig
  const { provider, model, apiKey, apiBase } = parsed.config;
}
```

### Backend: `parseLLMParams(raw)`

Like `parseProviderConfig`, but expects the config under a nested `llm` field: `{ llm: { provider, model, apiKey }, messages }`.

### Frontend: `buildProviderConfigPayload(config)`

Convert a `ProviderConfig` into a flat JSON payload for the request body.

```ts
import { buildProviderConfigPayload } from "@link1987/llm-byok";

const payload = buildProviderConfigPayload({
  provider: "openai",
  model: "gpt-4o",
  apiKey: "sk-...",
});

// { provider: "openai", model: "gpt-4o", apiKey: "sk-..." }
// Spread into useChat body or fetch body
```

### `validateConfig(config)`

Validate a `ProviderConfig` against the registry (checks provider id, model id).

```ts
import { validateConfig } from "@link1987/llm-byok";

const result = validateConfig({ provider: "openai", model: "gpt-4o", apiKey: "sk-..." });
if (result.valid) { /* ok */ }
else { console.log(result.errors); }
```

## CLI: `llm-byok-build`

Build script that fetches models.dev and generates `registry.json`:

```bash
npx llm-byok-build --config ./providers.config.yaml --output ./src/generated/registry.json
```
