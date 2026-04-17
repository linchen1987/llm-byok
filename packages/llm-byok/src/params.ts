import type { ProviderConfig } from "./types.js";
import { getProvider } from "./registry.js";

export function validateConfig(config: {
  provider: string;
  model: string;
  apiKey?: string;
}): { valid: true } | { valid: false; errors: string[] } {
  const errors: string[] = [];

  const provider = getProvider(config.provider);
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

  if (errors.length > 0) {
    return { valid: false, errors };
  }
  return { valid: true };
}

export function parseProviderConfig(
  raw: unknown,
): { valid: true; config: ProviderConfig } | { valid: false; errors: string[] } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, errors: ["request body is missing or not an object"] };
  }

  const obj = raw as Record<string, unknown>;
  const provider = obj.provider;
  const model = obj.model;
  const apiKey = obj.apiKey;
  const apiBase = obj.apiBase;

  if (typeof provider !== "string" || !provider) {
    return { valid: false, errors: ["provider is required"] };
  }
  if (typeof model !== "string" || !model) {
    return { valid: false, errors: ["model is required"] };
  }
  if (typeof apiKey !== "string" && apiKey !== undefined) {
    return { valid: false, errors: ["apiKey must be a string if provided"] };
  }

  const config: ProviderConfig = {
    provider,
    model,
    ...(apiKey ? { apiKey } : {}),
    ...(typeof apiBase === "string" ? { apiBase } : {}),
  };

  const validation = validateConfig(config);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors };
  }

  return { valid: true, config };
}

export function parseLLMParams(
  raw: unknown,
): { valid: true; config: ProviderConfig } | { valid: false; errors: string[] } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, errors: ["llm field is missing or not an object"] };
  }

  const obj = raw as Record<string, unknown>;
  const llm = obj.llm;
  if (!llm || typeof llm !== "object") {
    return { valid: false, errors: ["llm field is missing or not an object"] };
  }

  return parseProviderConfig(llm);
}

export function buildProviderConfigPayload(
  config: ProviderConfig,
): Record<string, string> {
  const payload: Record<string, string> = {
    provider: config.provider,
    model: config.model,
    ...(config.apiKey ? { apiKey: config.apiKey } : {}),
  };
  if (config.apiBase) {
    payload.apiBase = config.apiBase;
  }
  return payload;
}
