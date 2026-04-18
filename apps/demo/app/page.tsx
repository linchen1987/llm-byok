"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "ai/react";
import { useApiKey, useApiKeys, LLMConfigDialog } from "@link1987/llm-byok-react";
import {
  createRegistry,
  validateConfig,
  buildProviderConfigPayload,
} from "@link1987/llm-byok";
import type { Registry } from "@link1987/llm-byok";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import ApiKeysModal from "./ApiKeysModal";
import customRegistryData from "./custom-registry.json";

const PREFS_KEY = "llm-byok-demo-prefs";

const registry: Registry = createRegistry({ extra: customRegistryData as any });

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [providerId, setProviderId] = useState("");
  const [modelId, setModelId] = useState("");
  const [showKeys, setShowKeys] = useState(false);
  const [showSdkDialog, setShowSdkDialog] = useState(false);
  const [apiKey, setApiKey] = useApiKey(providerId);
  const { keys } = useApiKeys();

  const providerList = useMemo(() => registry.providers, []);
  const modelList = useMemo(
    () => registry.getModels(providerId),
    [providerId],
  );

  const validation = useMemo(() => {
    if (!providerId || !modelId || !apiKey) {
      return { valid: false as const, errors: [] };
    }
    return validateConfig({ provider: providerId, model: modelId, apiKey });
  }, [providerId, modelId, apiKey]);

  const isValid = validation.valid === true;
  const errors = validation.valid === false ? validation.errors : [];

  const providerConfig = useMemo(
    () =>
      providerId && modelId && apiKey
        ? { provider: providerId, model: modelId, apiKey }
        : null,
    [providerId, modelId, apiKey],
  );

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    error,
  } = useChat({
    body: providerConfig ? buildProviderConfigPayload(providerConfig) : {},
  });

  useEffect(() => {
    setMounted(true);
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (prefs) {
        setProviderId(prefs.provider);
        setModelId(prefs.model);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!mounted || !providerId) return;
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ provider: providerId, model: modelId }),
      );
    } catch {}
  }, [mounted, providerId, modelId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!mounted) return null;

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center gap-3 border-b px-6 py-3">
        <h1 className="text-lg font-bold">LLM BYOK Demo</h1>
        <span className="text-sm text-gray-500">
          @link1987/llm-byok + Vercel AI SDK
        </span>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-72 shrink-0 space-y-4 overflow-y-auto border-r bg-gray-50 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
            Configuration
          </h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Provider
            </label>
            <select
              value={providerId}
              onChange={(e) => {
                const id = e.target.value;
                setProviderId(id);
                const models = registry.getModels(id);
                setModelId(models[0]?.id ?? "");
              }}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="" disabled>
                Select a provider
              </option>
              {providerList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Model
            </label>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="" disabled>
                Select a model
              </option>
              {modelList.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              API Key
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your API key"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {!isValid && (providerId || apiKey) && (
            <div className="rounded-md bg-red-50 p-3">
              {errors.map((e, i) => (
                <p key={i} className="text-sm text-red-600">
                  {e}
                </p>
              ))}
            </div>
          )}

          {isValid && (
            <div className="rounded-md bg-green-50 p-3">
              <p className="text-sm text-green-600">
                Ready — {providerId} / {modelId}
              </p>
            </div>
          )}

          <hr className="border-gray-200" />

          <button
            onClick={() => setShowKeys(true)}
            className="flex w-full items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
            <span>🔑</span>
            <span>Demo Modal</span>
            <span className="flex-1" />
            {Object.keys(keys).length > 0 && (
              <span className="rounded-full bg-blue-100 px-1.5 text-xs text-blue-700">
                {Object.keys(keys).length}
              </span>
            )}
          </button>

          <button
            onClick={() => setShowSdkDialog(true)}
            className="flex w-full items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-700 hover:bg-blue-100"
          >
            <span>SDK ApiKeysDialog</span>
            <span className="flex-1" />
            {Object.keys(keys).length > 0 && (
              <span className="rounded-full bg-blue-200 px-1.5 text-xs text-blue-800">
                {Object.keys(keys).length}
              </span>
            )}
          </button>
        </aside>

        <main className="flex flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {messages.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <p className="text-gray-400">
                  Select a provider, model, and enter your API key to start
                  chatting.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-3 ${
                        msg.role === "user"
                          ? "bg-blue-600 text-white"
                          : "bg-gray-100 text-gray-900"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="prose prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              if (!isValid) {
                e.preventDefault();
                return;
              }
              handleSubmit(e);
            }}
            className="border-t px-6 py-4"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={handleInputChange}
                placeholder={
                  isValid
                    ? "Type a message..."
                    : "Configure provider, model, and API key first"
                }
                disabled={isLoading}
                className="flex-1 rounded-lg border px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={stop}
                  className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!isValid || !input.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Send
                </button>
              )}
            </div>
            {error && (
              <p className="mt-2 text-sm text-red-600">{error.message}</p>
            )}
          </form>
        </main>
      </div>

      <ApiKeysModal open={showKeys} onClose={() => setShowKeys(false)} />

      <LLMConfigDialog
        open={showSdkDialog}
        onClose={() => setShowSdkDialog(false)}
      />
    </div>
  );
}
