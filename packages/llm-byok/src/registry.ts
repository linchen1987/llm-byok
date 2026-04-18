import type { ProviderDef, ModelDef } from "./types.js";
import defaultData from "./generated/registry.json" with { type: "json" };

const defaultProviders: ProviderDef[] = defaultData as ProviderDef[];

function findProvider(list: ProviderDef[], id: string): ProviderDef | undefined {
  return list.find((p) => p.id === id);
}

function deepMergeProviders(
  base: ProviderDef[],
  extra: ProviderDef[],
): ProviderDef[] {
  const map = new Map<string, ProviderDef>();
  for (const p of base) {
    map.set(p.id, { ...p, models: [...p.models] });
  }
  for (const p of extra) {
    const existing = map.get(p.id);
    if (existing) {
      const modelMap = new Map<string, ModelDef>();
      for (const m of existing.models) modelMap.set(m.id, m);
      for (const m of p.models) modelMap.set(m.id, m);
      map.set(p.id, {
        ...existing,
        ...p,
        models: Array.from(modelMap.values()),
      });
    } else {
      map.set(p.id, { ...p, models: [...p.models] });
    }
  }
  return Array.from(map.values());
}

export interface Registry {
  providers: ProviderDef[];
  getProvider(id: string): ProviderDef | undefined;
  getModels(providerId: string): ModelDef[];
  getProviderAndModel(
    providerId: string,
    modelId: string,
  ): { provider: ProviderDef; model: ModelDef } | undefined;
  validateConfig(config: {
    provider: string;
    model: string;
    apiKey: string;
  }): { valid: true } | { valid: false; errors: string[] };
}

export function createRegistry(options?: {
  data?: ProviderDef[];
  extra?: ProviderDef[];
}): Registry {
  let providers: ProviderDef[];
  if (options?.data) {
    providers = options.data;
  } else if (options?.extra) {
    providers = deepMergeProviders(defaultProviders, options.extra);
  } else {
    providers = defaultProviders;
  }

  return {
    providers,
    getProvider(id: string) {
      return findProvider(providers, id);
    },
    getModels(providerId: string) {
      return findProvider(providers, providerId)?.models ?? [];
    },
    getProviderAndModel(providerId: string, modelId: string) {
      const provider = findProvider(providers, providerId);
      if (!provider) return undefined;
      const model = provider.models.find((m) => m.id === modelId);
      if (!model) return undefined;
      return { provider, model };
    },
    validateConfig(config) {
      const errors: string[] = [];
      const provider = findProvider(providers, config.provider);
      if (!provider) {
        errors.push(`Unknown provider: "${config.provider}"`);
      } else {
        const model = provider.models.find((m) => m.id === config.model);
        if (!model) {
          errors.push(
            `Unknown model: "${config.model}" for provider "${config.provider}"`,
          );
        }
      }
      if (!config.apiKey) {
        errors.push("apiKey is required");
      }
      if (errors.length > 0) return { valid: false, errors };
      return { valid: true };
    },
  };
}
