import type { ProviderDef } from "@link1987/llm-byok";

interface ProviderSelectorProps {
  value: string;
  onChange: (id: string) => void;
  providers: ProviderDef[];
  className?: string;
}

export function ProviderSelector({
  value,
  onChange,
  providers,
  className,
}: ProviderSelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className ?? "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"}
    >
      <option value="" disabled>
        Select a provider
      </option>
      {providers.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
