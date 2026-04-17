import { useMemo } from "react";
import { createRegistry } from "@link1987/llm-byok";
import type { Registry } from "@link1987/llm-byok";
import { ProviderSelector } from "./ProviderSelector.js";
import { ModelSelector } from "./ModelSelector.js";
import { ApiKeyInput } from "./ApiKeyInput.js";

interface LLMConfigPanelProps {
  providerId: string;
  modelId: string;
  apiKey?: string;
  onProviderChange: (id: string) => void;
  onModelChange: (id: string) => void;
  onApiKeyChange: (key: string) => void;
  registry?: Registry;
  className?: string;
  showApiKey?: boolean;
}

export function LLMConfigPanel({
  providerId,
  modelId,
  apiKey,
  onProviderChange,
  onModelChange,
  onApiKeyChange,
  registry,
  className,
  showApiKey = true,
}: LLMConfigPanelProps) {
  const reg = useMemo(() => registry ?? createRegistry(), [registry]);

  const providerList = reg.providers;
  const modelList = reg.getModels(providerId);

  const handleProviderChange = (id: string) => {
    onProviderChange(id);
    const models = reg.getModels(id);
    onModelChange(models[0]?.id ?? "");
  };

  return (
    <div className={className ?? "space-y-4"}>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Provider
        </label>
        <ProviderSelector
          value={providerId}
          onChange={handleProviderChange}
          providers={providerList}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Model
        </label>
        <ModelSelector
          value={modelId}
          onChange={onModelChange}
          models={modelList}
        />
      </div>

      {showApiKey && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            API Key
          </label>
          <ApiKeyInput value={apiKey} onChange={onApiKeyChange} />
        </div>
      )}
    </div>
  );
}
