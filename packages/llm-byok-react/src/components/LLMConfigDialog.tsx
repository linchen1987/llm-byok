import { useMemo, useState } from "react";
import { createRegistry } from "@link1987/llm-byok";
import type { ProviderDef, Registry } from "@link1987/llm-byok";
import { useApiKeys } from "../headless/useApiKey.js";

interface LLMConfigDialogProps {
  open: boolean;
  onClose: () => void;
  providers?: ProviderDef[];
  registry?: Registry;
  className?: string;
  title?: string;
}

function maskKey(key: string): string {
  if (key.length <= 8) return "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
  return key.slice(0, 4) + "\u2022\u2022\u2022\u2022" + key.slice(-4);
}

export function LLMConfigDialog({
  open,
  onClose,
  providers: providersProp,
  registry,
  className,
  title = "API Keys",
}: LLMConfigDialogProps) {
  const { keys, setKey, removeKey } = useApiKeys();
  const providerList = useMemo(() => {
    if (providersProp) return providersProp;
    const reg = registry ?? createRegistry();
    return reg.providers;
  }, [providersProp, registry]);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  if (!open) return null;

  const startEdit = (providerId: string) => {
    setEditingId(providerId);
    setDraft(keys[providerId] ?? "");
  };

  const save = (providerId: string) => {
    if (draft.trim()) {
      setKey(providerId, draft.trim());
    }
    setEditingId(null);
    setDraft("");
  };

  const cancel = () => {
    setEditingId(null);
    setDraft("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={
          className ??
          "mx-4 max-h-[80vh] w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl"
        }
      >
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-gray-50">
              <tr>
                <th className="px-6 py-2 text-left font-medium text-gray-500">
                  Provider
                </th>
                <th className="px-6 py-2 text-left font-medium text-gray-500">
                  API Key
                </th>
                <th className="px-6 py-2 text-right font-medium text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {providerList.map((p) => {
                const hasKey = !!keys[p.id];
                const isEditing = editingId === p.id;

                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-6 py-3 font-medium">{p.name}</td>
                    <td className="px-6 py-3">
                      {isEditing ? (
                        <input
                          type="password"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") save(p.id);
                            if (e.key === "Escape") cancel();
                          }}
                          autoFocus
                          placeholder="Enter API key"
                          className="w-full rounded border border-blue-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      ) : hasKey ? (
                        <span className="font-mono text-xs text-gray-500">
                          {maskKey(keys[p.id])}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">
                          Not configured
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {isEditing ? (
                          <>
                            <button
                              onClick={() => save(p.id)}
                              className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50"
                            >
                              Save
                            </button>
                            <button
                              onClick={cancel}
                              className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => startEdit(p.id)}
                              className="rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50"
                            >
                              {hasKey ? "Edit" : "Set"}
                            </button>
                            {hasKey && (
                              <button
                                onClick={() => removeKey(p.id)}
                                className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="border-t px-6 py-3">
          <p className="text-xs text-gray-400">
            {Object.keys(keys).length > 0
              ? `${Object.keys(keys).length} key(s) configured.`
              : "No keys configured."}
          </p>
        </div>
      </div>
    </div>
  );
}
