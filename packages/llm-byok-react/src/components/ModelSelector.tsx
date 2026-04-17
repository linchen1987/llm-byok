import type { ModelDef } from "@link1987/llm-byok";

interface ModelSelectorProps {
  value: string;
  onChange: (id: string) => void;
  models: ModelDef[];
  className?: string;
}

export function ModelSelector({
  value,
  onChange,
  models,
  className,
}: ModelSelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className ?? "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"}
    >
      <option value="" disabled>
        Select a model
      </option>
      {models.map((m) => (
        <option key={m.id} value={m.id}>
          {m.name}
        </option>
      ))}
    </select>
  );
}
