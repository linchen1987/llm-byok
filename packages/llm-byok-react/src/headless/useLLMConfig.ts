import { useCallback, useMemo, useRef, useState } from "react";
import {
  createRegistry,
  validateConfig,
  type ProviderDef,
  type ModelDef,
  type ProviderConfig,
  type Registry,
} from "@link1987/llm-byok";

export interface UseLLMConfigOptions {
  registry?: Registry;
  initial?: Partial<ProviderConfig>;
  onChange?: (config: ProviderConfig) => void;
}

export interface UseLLMConfigReturn {
  config: ProviderConfig;
  setProvider: (id: string) => void;
  setModel: (id: string) => void;
  setApiKey: (key: string) => void;
  setConfig: (config: Partial<ProviderConfig>) => void;
  providers: ProviderDef[];
  models: ModelDef[];
  isValid: boolean;
  errors: string[];
}

export function useLLMConfig(options?: UseLLMConfigOptions): UseLLMConfigReturn {
  const registry = useMemo(
    () => options?.registry ?? createRegistry(),
    [options?.registry],
  );

  const [config, setConfigState] = useState<ProviderConfig>({
    provider: options?.initial?.provider ?? "",
    model: options?.initial?.model ?? "",
    apiKey: options?.initial?.apiKey ?? "",
    ...(options?.initial?.apiBase ? { apiBase: options?.initial.apiBase } : {}),
  });

  const onChangeRef = useRef(options?.onChange);
  onChangeRef.current = options?.onChange;

  const updateConfig = useCallback(
    (updater: (prev: ProviderConfig) => ProviderConfig) => {
      setConfigState((prev) => {
        const next = updater(prev);
        onChangeRef.current?.(next);
        return next;
      });
    },
    [],
  );

  const allProviders = registry.providers;

  const currentModels = useMemo(
    () => registry.getModels(config.provider),
    [registry, config.provider],
  );

  const validation = useMemo(
    () =>
      config.provider && config.model
        ? validateConfig({
            provider: config.provider,
            model: config.model,
            apiKey: config.apiKey,
          })
        : { valid: false as const, errors: [] },
    [config.provider, config.model, config.apiKey],
  );

  const setProvider = useCallback(
    (id: string) => {
      updateConfig((prev) => {
        const models = registry.getModels(id);
        const firstModel = models[0]?.id ?? "";
        return { ...prev, provider: id, model: firstModel };
      });
    },
    [registry, updateConfig],
  );

  const setModel = useCallback(
    (id: string) => {
      updateConfig((prev) => ({ ...prev, model: id }));
    },
    [updateConfig],
  );

  const setApiKey = useCallback(
    (key: string) => {
      updateConfig((prev) => ({ ...prev, apiKey: key }));
    },
    [updateConfig],
  );

  const setConfig = useCallback(
    (partial: Partial<ProviderConfig>) => {
      updateConfig((prev) => ({ ...prev, ...partial }));
    },
    [updateConfig],
  );

  return {
    config,
    setProvider,
    setModel,
    setApiKey,
    setConfig,
    providers: allProviders,
    models: currentModels,
    isValid: validation.valid === true,
    errors: validation.valid === false ? validation.errors : [],
  };
}
