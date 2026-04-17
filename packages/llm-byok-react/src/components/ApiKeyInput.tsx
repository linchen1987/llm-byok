interface ApiKeyInputProps {
  value?: string;
  onChange: (key: string) => void;
  className?: string;
  placeholder?: string;
}

export function ApiKeyInput({
  value,
  onChange,
  className,
  placeholder = "Enter your API key",
}: ApiKeyInputProps) {
  return (
    <input
      type="password"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={className ?? "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"}
    />
  );
}
