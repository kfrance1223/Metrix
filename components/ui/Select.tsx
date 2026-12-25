interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export default function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}
        className="w-full min-w-0 rounded-xl border border-input-border bg-input px-3 py-2 text-foreground focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/20">
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}
