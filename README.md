# llm-byok

Bring Your Own Key — LLM provider/model registry & React UI components.

## Monorepo Structure

```
packages/llm-byok         # @link1987/llm-byok — provider/model registry, types, CLI build tool
packages/llm-byok-react   # @link1987/llm-byok-react — React headless hooks + TailwindCSS UI components
apps/demo                  # Next.js demo app
```

## Quick Start

```bash
pnpm install
pnpm build          # build all packages (auto-runs build:registry first)
pnpm dev            # watch mode for all packages
```

## Scripts

| Command                | Description                                      |
| ---------------------- | ------------------------------------------------ |
| `pnpm build`           | Build all packages (includes registry generation) |
| `pnpm build:registry`  | Regenerate `registry.json` from providers.config.yaml + models.dev |
| `pnpm dev`             | Watch mode for all packages                      |
| `pnpm lint`            | Lint all packages                                |
| `pnpm test`            | Run tests                                        |
| `pnpm clean`           | Clean all build artifacts                        |

## How It Works

1. `providers.config.yaml` defines which providers and models to include
2. `build:registry` fetches model metadata from [models.dev](https://models.dev) and merges with the config to generate `registry.json`
3. Packages consume the generated registry for provider/model selection
