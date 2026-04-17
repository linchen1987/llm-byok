import { useLLMConfig } from "../headless/useLLMConfig.js";
import { ProviderSelector } from "./ProviderSelector.js";
import { ModelSelector } from "./ModelSelector.js";
import { ApiKeyInput } from "./ApiKeyInput.js";
import type { ProviderConfig, Registry } from "@link1987/llm-byok";

interface LLMConfigPanelProps {
  value: ProviderConfig;
  onChange: (config: Partial<ProviderConfig>) => void;
  registry?: Registry;
  className?: string;
  showApiKey?: boolean;
}

export function LLMConfigPanel({
  value,
  onChange,
  registry,
  className,
  showApiKey = true,
}: LLMConfigPanelProps) {
  const { providers, models, setProvider, setModel, setApiKey, errors, isValid } =
    useLLMConfig({
      registry,
      initial: value,
      onChange: (c) => onChange(c),
    });

  return (
    <div className={className ?? "space-y-4"}>
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Provider
        </label>
        <ProviderSelector
          value={value.provider}
          onChange={setProvider}
          providers={providers}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Model
        </label>
        <ModelSelector
          value={value.model}
          onChange={setModel}
          models={models}
        />
      </div>

      {showApiKey && (
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            API Key
          </label>
          <ApiKeyInput value={value.apiKey} onChange={setApiKey} />
        </div>
      )}

      {errors.length > 0 && (
        <div className="rounded-md bg-red-50 p-3">
          {errors.map((err, i) => (
            <p key={i} className="text-sm text-red-600">
              {err}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
