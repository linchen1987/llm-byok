import { streamText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { getProviderAndModel } from "@link1987/llm-byok";
import type { ProviderConfig } from "@link1987/llm-byok";

export const maxDuration = 30;

function createModel(config: ProviderConfig) {
  const result = getProviderAndModel(config.provider, config.model);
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
  const { messages, provider, model, apiKey, apiBase } = await req.json();

  if (!provider || !model || !apiKey) {
    return new Response(
      JSON.stringify({ error: "Missing provider, model, or apiKey" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const config: ProviderConfig = { provider, model, apiKey, apiBase };
  const aiModel = createModel(config);

  const result = streamText({
    model: aiModel,
    messages,
    system: "You are a helpful assistant.",
  });

  return result.toDataStreamResponse();
}
