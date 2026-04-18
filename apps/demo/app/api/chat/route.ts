import { streamText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import {
  createRegistry,
  parseProviderConfig,
} from "@link1987/llm-byok";
import type { ProviderConfig } from "@link1987/llm-byok";
import customRegistryData from "../../custom-registry.json";

export const maxDuration = 30;

const registry = createRegistry({ extra: customRegistryData as any });

function createModel(config: ProviderConfig) {
  const result = registry.getProviderAndModel(config.provider, config.model);
  if (!result) {
    throw new Error(
      `Unknown provider/model: ${config.provider}/${config.model}`,
    );
  }

  const { provider } = result;
  const modelId = config.model;

  switch (provider.adapter) {
    case "openai":
      return createOpenAI({ apiKey: config.apiKey })(modelId);
    case "anthropic":
      return createAnthropic({ apiKey: config.apiKey })(modelId);
    case "google":
      return createGoogleGenerativeAI({ apiKey: config.apiKey })(modelId);
    case "openai-compatible":
      return createOpenAI({
        apiKey: config.apiKey,
        baseURL: config.apiBase || provider.apiBase,
      })(modelId);
    default: {
      const _exhaustive: never = provider.adapter;
      throw new Error(`Unsupported adapter: ${_exhaustive}`);
    }
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = parseProviderConfig(body);

  if (!parsed.valid) {
    return new Response(
      JSON.stringify({ error: parsed.errors.join("; ") }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const aiModel = createModel(parsed.config);
  const { messages } = body;

  const result = streamText({
    model: aiModel,
    messages,
    system: "You are a helpful assistant.",
  });

  return result.toDataStreamResponse();
}
