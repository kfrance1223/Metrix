"use client";

import { useState, type FormEvent } from "react";
import { createSubmetric, updateSubmetric } from "@/lib/actions";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import type { Submetric, UnitType, TrackingPeriod, AggregationType } from "@/types";

interface SubmetricFormProps {
  metricId: string;
  submetric?: Submetric; // edits this item; creates one when omitted
  onClose: () => void;
  onSubmit: () => void;
}

const UNIT_TYPES: { value: UnitType; label: string }[] = [
  { value: "number", label: "Number" },
  { value: "time", label: "Time (hours)" },
  { value: "currency", label: "Currency" },
  { value: "percentage", label: "Percentage" },
  { value: "boolean", label: "Yes / No (habit)" },
];

const TRACKING_PERIODS: { value: TrackingPeriod; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const AGGREGATION_TYPES: { value: AggregationType; label: string }[] = [
  { value: "sum", label: "Add them up (steps, spending)" },
  { value: "latest", label: "Use the latest (weight, balance)" },
];

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

function Select<T extends string>({ label, value, options, onChange }: SelectProps<T>) {
  return (
    <label className="flex flex-col gap-1">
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

export default function SubmetricForm({
  metricId, submetric, onClose, onSubmit,
}: SubmetricFormProps) {
  const [name, setName] = useState(submetric?.name ?? "");
  const [unitType, setUnitType] = useState<UnitType>(submetric?.unit_type ?? "number");
  const [unitLabel, setUnitLabel] = useState(submetric?.unit_label ?? "");
  const [targetValue, setTargetValue] = useState(String(submetric?.target_value ?? 1));
  const [trackingPeriod, setTrackingPeriod] = useState<TrackingPeriod>(
    submetric?.tracking_period ?? "daily"
  );
  const [aggregationType, setAggregationType] = useState<AggregationType>(
    submetric?.aggregation_type ?? "sum"
  );
  const [weight, setWeight] = useState(String(submetric?.weight ?? 100));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isBoolean = unitType === "boolean";

  const handleUnitTypeChange = (next: UnitType) => {
    setUnitType(next);
    // Swap the untouched default so a percentage doesn't start with a 1% target.
    if (next === "percentage" && targetValue === "1") setTargetValue("100");
    if (unitType === "percentage" && targetValue === "100") setTargetValue("1");
    if (next === "boolean") {
      setTargetValue("1");
      setAggregationType("latest");
      setUnitLabel("");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const target = parseFloat(targetValue);
    if (!(target > 0)) {
      setError("Target must be greater than 0");
      return;
    }

    setLoading(true);
    try {
      const data = {
        name,
        unit_type: unitType,
        unit_label: unitLabel || null,
        target_value: target,
        tracking_period: trackingPeriod,
        aggregation_type: aggregationType,
        weight: parseInt(weight, 10),
      };
      if (submetric) await updateSubmetric(submetric.id, data);
      else await createSubmetric({ metric_id: metricId, ...data });
      onSubmit();
    } catch (err) {
      console.error(err);
      setError("Couldn't save this item. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input label="Name" placeholder="e.g., Gym hours" required
        value={name} onChange={(e) => setName(e.target.value)} />

      <div className="grid grid-cols-2 gap-3">
        <Select label="Type" value={unitType} options={UNIT_TYPES} onChange={handleUnitTypeChange} />
        <Select label="Track" value={trackingPeriod} options={TRACKING_PERIODS} onChange={setTrackingPeriod} />
      </div>

      {!isBoolean && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Target" type="number" min="0" step="any" required
              value={targetValue} onChange={(e) => setTargetValue(e.target.value)} />
            <Input label="Unit (optional)" placeholder="e.g., hrs, kcal, $"
              value={unitLabel} onChange={(e) => setUnitLabel(e.target.value)} />
          </div>
          <Select label="Several entries in one period" value={aggregationType}
            options={AGGREGATION_TYPES} onChange={setAggregationType} />
        </>
      )}

      <div>
        <Input label="Importance (0-100)" type="number" min="0" max="100" step="1" required
          value={weight} onChange={(e) => setWeight(e.target.value)} />
        <p className="mt-1 text-xs text-muted-foreground">
          Items with a higher number count for more of this metric&apos;s score.
        </p>
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving…" : submetric ? "Save" : "Create"}
        </Button>
      </div>
    </form>
  );
}
