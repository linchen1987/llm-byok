"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "ai/react";
import {
  useLLMConfig,
  ProviderSelector,
  ModelSelector,
  ApiKeyInput,
} from "@link1987/llm-byok-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const STORAGE_KEY = "llm-byok-demo-config";

export default function Home() {
  const [mounted, setMounted] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const {
    config,
    setConfig,
    setProvider,
    setModel,
    setApiKey,
    providers: providerList,
    models,
    isValid,
    errors,
  } = useLLMConfig({
    onChange: (c) => {
      if (!mounted) return;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
      } catch {}
    },
  });

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    error,
  } = useChat({
    body: {
      provider: config.provider,
      model: config.model,
      apiKey: config.apiKey,
      apiBase: config.apiBase,
    },
  });

  useEffect(() => {
    setMounted(true);
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved) setConfig(saved);
    } catch {}
  }, [setConfig]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (!mounted) {
    return null;
  }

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
            <ProviderSelector
              value={config.provider}
              onChange={setProvider}
              providers={providerList}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Model
            </label>
            <ModelSelector
              value={config.model}
              onChange={setModel}
              models={models}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              API Key
            </label>
            <ApiKeyInput value={config.apiKey} onChange={setApiKey} />
          </div>

          {!isValid && (config.provider || config.apiKey) && (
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
                Ready — {config.provider} / {config.model}
              </p>
            </div>
          )}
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
    </div>
  );
}
