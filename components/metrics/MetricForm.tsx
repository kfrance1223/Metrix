"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { createMetric, updateMetric } from "@/lib/actions";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import type { Metric } from "@/types";

const COLOR_OPTIONS = [
  { value: "#f59e0b", label: "Gold" },
  { value: "#d97706", label: "Amber" },
  { value: "#92400e", label: "Brown" },
  { value: "#ef4444", label: "Red" },
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Emerald" },
  { value: "#8b5cf6", label: "Violet" },
];

interface MetricFormProps {
  metric?: Metric; // edits this metric; creates one when omitted
  onClose: () => void;
  onSubmit: () => void;
}

export default function MetricForm({
  metric,
  onClose,
  onSubmit,
}: MetricFormProps) {
  const [name, setName] = useState(metric?.name ?? "");
  const [color, setColor] = useState(metric?.color ?? COLOR_OPTIONS[0].value);
  const [weight, setWeight] = useState(String(metric?.weight ?? 100));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = { name, color, weight: parseInt(weight, 10) };
      if (metric) await updateMetric(metric.id, data);
      else await createMetric(data);
      onSubmit();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save metric"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Name"
        placeholder="e.g., Fitness"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <div>
        <Input label="Importance (0-100)" type="number" min="0" max="100" step="1" required
          value={weight} onChange={(e) => setWeight(e.target.value)} />
        <p className="mt-1 text-xs text-muted-foreground">
          Metrics with a higher number count for more of your overall score.
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm text-muted-foreground">Color</legend>
        <div className="flex flex-wrap gap-2">
          {COLOR_OPTIONS.map(({ value, label }) => (
            <button key={value} type="button" onClick={() => setColor(value)}
              aria-label={label} aria-pressed={color === value}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full text-white"
              style={{ backgroundColor: value }}>
              {color === value && <Check size={18} strokeWidth={3} aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          type="submit"
          disabled={loading}
        >
          {loading ? "Saving…" : metric ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
