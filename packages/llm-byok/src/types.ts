export type AdapterFamily =
  | "openai"
  | "anthropic"
  | "google"
  | "openai-compatible";

export interface ModelDef {
  id: string;
  name: string;
  contextWindow?: number;
  maxOutput?: number;
  capabilities?: string[];
  cost?: {
    input?: number;
    output?: number;
  };
}

export interface ProviderDef {
  id: string;
  name: string;
  icon?: string;
  adapter: AdapterFamily;
  apiBase: string;
  models: ModelDef[];
}

export interface ProviderConfig {
  provider: string;
  model: string;
  apiKey?: string;
  apiBase?: string;
}

export type LLMRequestParams<T = Record<string, unknown>> = {
  llm: ProviderConfig;
} & T;
