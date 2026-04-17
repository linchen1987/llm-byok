import { useCallback, useSyncExternalStore } from "react";

const API_KEYS_KEY = "@link1987/llm-byok/api-keys";

const EMPTY_KEYS: Record<string, string> = {};
let snapshot: Record<string, string> | undefined;
const listeners = new Set<() => void>();

function readStore(): Record<string, string> {
  if (snapshot === undefined) {
    if (typeof window === "undefined") return EMPTY_KEYS;
    try {
      const raw = localStorage.getItem(API_KEYS_KEY);
      snapshot = raw ? JSON.parse(raw) : {};
    } catch {
      snapshot = {};
    }
  }
  return snapshot!;
}

function writeStore(next: Record<string, string>) {
  snapshot = next;
  try {
    localStorage.setItem(API_KEYS_KEY, JSON.stringify(next));
  } catch {}
  for (const l of listeners) l();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export interface UseApiKeysReturn {
  keys: Record<string, string>;
  setKey: (providerId: string, apiKey: string) => void;
  removeKey: (providerId: string) => void;
}

export function useApiKeys(): UseApiKeysReturn {
  const keys = useSyncExternalStore(subscribe, readStore, () => EMPTY_KEYS);

  const setKey = useCallback((providerId: string, apiKey: string) => {
    writeStore({ ...readStore(), [providerId]: apiKey });
  }, []);

  const removeKey = useCallback((providerId: string) => {
    const next = { ...readStore() };
    delete next[providerId];
    writeStore(next);
  }, []);

  return { keys, setKey, removeKey };
}

export function useApiKey(
  providerId: string,
): [string, (key: string) => void] {
  const { keys, setKey } = useApiKeys();
  return [
    keys[providerId] ?? "",
    useCallback(
      (key: string) => setKey(providerId, key),
      [providerId, setKey],
    ),
  ];
}
