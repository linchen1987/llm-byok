#!/usr/bin/env node

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import yaml from "js-yaml";

const MODELS_DEV_URL = "https://models.dev/api.json";

const ADAPTER_MAP: Record<string, string> = {
  "@ai-sdk/openai": "openai",
  "@ai-sdk/anthropic": "anthropic",
  "@ai-sdk/openai-compatible": "openai-compatible",
  "@ai-sdk/google": "google",
};

const DEFAULT_API_BASES: Record<string, string> = {
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  google: "https://generativelanguage.googleapis.com/v1beta",
  deepseek: "https://api.deepseek.com/v1",
  xai: "https://api.x.ai/v1",
  moonshotai: "https://api.moonshot.cn/v1",
  zhipuai: "https://open.bigmodel.cn/api/paas/v4",
  minimax: "https://api.minimax.chat/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

interface ModelsDevProvider {
  id: string;
  name: string;
  npm?: string;
  api?: string;
  models: Record<
    string,
    {
      id: string;
      name: string;
      limit?: { context?: number; output?: number };
      tool_call?: boolean;
      modalities?: { input?: string[]; output?: string[] };
      reasoning?: boolean;
      structured_output?: boolean;
      cost?: { input?: number; output?: number };
    }
  >;
}

interface ConfigProvider {
  name?: string;
  adapter?: string;
  apiBase?: string;
  models?: string[];
}

interface ConfigInlineModel {
  id: string;
  name: string;
  contextWindow?: number;
  maxOutput?: number;
  capabilities?: string[];
}

interface ConfigProviderInline {
  name?: string;
  adapter?: string;
  apiBase?: string;
  models?: ConfigInlineModel[];
}

type ConfigEntry = ConfigProvider | ConfigProviderInline;

function isInlineModel(
  m: string | ConfigInlineModel,
): m is ConfigInlineModel {
  return typeof m === "object";
}

interface ProviderConfigFile {
  providers: Record<string, ConfigEntry>;
}

interface OutputModel {
  id: string;
  name: string;
  contextWindow?: number;
  maxOutput?: number;
  capabilities?: string[];
  cost?: { input?: number; output?: number };
}

interface OutputProvider {
  id: string;
  name: string;
  icon?: string;
  adapter: string;
  apiBase: string;
  models: OutputModel[];
}

function parseArgs(args: string[]): {
  config: string;
  output: string;
} {
  let config = "";
  let output = "";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--config" && args[i + 1]) {
      config = args[++i];
    } else if (args[i] === "--output" && args[i + 1]) {
      output = args[++i];
    }
  }

  if (!config || !output) {
    console.error(
      "Usage: llm-byok-build --config <path> --output <path>",
    );
    process.exit(1);
  }

  return { config, output };
}

function resolveSdkDefaultRegistry(): string | undefined {
  const scriptDir = dirname(new URL(import.meta.url).pathname);
  const candidates = [
    resolve(scriptDir, "../../src/generated/registry.json"),
    resolve(scriptDir, "../src/generated/registry.json"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

async function fetchWithCache(
  url: string,
  cachePath: string,
): Promise<Record<string, ModelsDevProvider>> {
  try {
    console.log(`Fetching ${url}...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Record<string, ModelsDevProvider>;

    try {
      writeFileSync(cachePath, JSON.stringify(data, null, 2));
    } catch {
      // cache write failure is non-fatal
    }

    return data;
  } catch (err) {
    if (existsSync(cachePath)) {
      console.warn(
        `Failed to fetch ${url}, using cached data. Error: ${err}`,
      );
      return JSON.parse(readFileSync(cachePath, "utf-8"));
    }
    throw new Error(
      `Failed to fetch ${url} and no cache available: ${err}`,
    );
  }
}

function transformModel(
  raw: ModelsDevProvider["models"][string],
): OutputModel {
  const capabilities: string[] = ["chat"];
  if (raw.tool_call) capabilities.push("tool_use");
  if (raw.modalities?.input?.includes("image")) capabilities.push("vision");
  if (raw.reasoning) capabilities.push("reasoning");
  if (raw.structured_output) capabilities.push("structured_output");

  const model: OutputModel = {
    id: raw.id,
    name: raw.name,
    ...(raw.limit?.context ? { contextWindow: raw.limit.context } : {}),
    ...(raw.limit?.output ? { maxOutput: raw.limit.output } : {}),
    capabilities,
    ...(raw.cost ? { cost: raw.cost } : {}),
  };

  return model;
}

function getAdapter(npm?: string, fallback?: string): string {
  if (fallback) return fallback;
  if (npm && ADAPTER_MAP[npm]) return ADAPTER_MAP[npm];
  return "openai-compatible";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const cacheDir = resolve(
    process.env.XDG_CACHE_HOME ||
      (process.platform === "win32"
        ? `${process.env.LOCALAPPDATA}`
        : `${process.env.HOME}/.cache`),
    "llm-byok",
  );
  const cachePath = resolve(cacheDir, "models-dev-api.json");

  if (!existsSync(cacheDir)) {
    mkdirSync(cacheDir, { recursive: true });
  }

  const modelsDevData = await fetchWithCache(MODELS_DEV_URL, cachePath);

  const configFile = yaml.load(
    readFileSync(args.config, "utf-8"),
  ) as ProviderConfigFile;

  const result: OutputProvider[] = [];
  const warnings: string[] = [];

  for (const [providerId, config] of Object.entries(configFile.providers)) {
    const modelsDevProvider = modelsDevData[providerId];

    if (!modelsDevProvider && !config.apiBase) {
      warnings.push(
        `Provider "${providerId}" not found in models.dev and no apiBase configured — skipping`,
      );
      continue;
    }

    // Determine if this is an inline config (with full model objects)
    const firstModel = Array.isArray(config.models)
      ? config.models[0]
      : undefined;
    const hasInlineModels = firstModel && isInlineModel(firstModel);

    if (hasInlineModels) {
      const adapter = getAdapter(undefined, config.adapter);
      result.push({
        id: providerId,
        name: config.name || providerId,
        adapter,
        apiBase: config.apiBase || DEFAULT_API_BASES[providerId] || "",
        models: (config.models as ConfigInlineModel[]).map((m) => ({
          id: m.id,
          name: m.name,
          ...(m.contextWindow ? { contextWindow: m.contextWindow } : {}),
          ...(m.maxOutput ? { maxOutput: m.maxOutput } : {}),
          ...(m.capabilities ? { capabilities: m.capabilities } : {}),
        })),
      });
      continue;
    }

    if (!modelsDevProvider) {
      warnings.push(
        `Provider "${providerId}" not found in models.dev — skipping`,
      );
      continue;
    }

    const modelIds = (config as ConfigProvider).models ?? [];
    const includeAll = modelIds.length === 0;

    const selectedModels: OutputModel[] = [];
    const allDevModels = Object.values(modelsDevProvider.models);

    for (const modelId of modelIds) {
      const devModel = allDevModels.find((m) => m.id === modelId);
      if (!devModel) {
        warnings.push(
          `Model "${modelId}" not found in models.dev for provider "${providerId}" — skipping`,
        );
        continue;
      }
      selectedModels.push(transformModel(devModel));
    }

    if (includeAll) {
      for (const devModel of allDevModels) {
        selectedModels.push(transformModel(devModel));
      }
    }

    const adapter = getAdapter(
      modelsDevProvider.npm,
      config.adapter,
    );

    result.push({
      id: providerId,
      name: config.name || modelsDevProvider.name,
      adapter,
      apiBase:
        config.apiBase ||
        modelsDevProvider.api ||
        DEFAULT_API_BASES[providerId] ||
        "",
      models: selectedModels,
    });
  }

  // Merge with SDK default registry
  let finalProviders = result;
  const sdkDefault = resolveSdkDefaultRegistry();
  if (sdkDefault && resolve(args.output) !== resolve(sdkDefault)) {
    const existing = JSON.parse(
      readFileSync(sdkDefault, "utf-8"),
    ) as OutputProvider[];
    const map = new Map<string, OutputProvider>();
    for (const p of existing) map.set(p.id, p);
    for (const p of result) {
      if (map.has(p.id)) {
        const existingP = map.get(p.id)!;
        const modelMap = new Map<string, OutputModel>();
        for (const m of existingP.models) modelMap.set(m.id, m);
        for (const m of p.models) modelMap.set(m.id, m);
        map.set(p.id, { ...existingP, ...p, models: [...modelMap.values()] });
      } else {
        map.set(p.id, p);
      }
    }
    finalProviders = [...map.values()];
  }

  const outputDir = dirname(resolve(args.output));
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  writeFileSync(resolve(args.output), JSON.stringify(finalProviders, null, 2));

  console.log(
    `Generated registry with ${finalProviders.length} providers → ${resolve(args.output)}`,
  );

  for (const w of warnings) {
    console.warn(`⚠ ${w}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
