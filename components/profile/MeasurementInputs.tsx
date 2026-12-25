// Values stay in cm and kg. Imperial inputs keep their own text, so remount them (`key`) to
// pick up a value changed elsewhere.

"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import { cmToFeetInches, feetInchesToCm, kgToLb, lbToKg } from "@/lib/units";
import type { UnitSystem } from "@/types";

interface MeasurementInputProps {
  unitSystem: UnitSystem;
  value: string; // cm or kg; empty when not set
  onChange: (value: string) => void;
}

export function HeightInput({ unitSystem, value, onChange }: MeasurementInputProps) {
  if (unitSystem === "imperial") return <ImperialHeightInput value={value} onChange={onChange} />;
  return (
    <Input label="Height (cm)" type="number" min="100" max="250" step="any"
      value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

export function WeightInput({ unitSystem, value, onChange }: MeasurementInputProps) {
  if (unitSystem === "imperial") return <ImperialWeightInput value={value} onChange={onChange} />;
  return (
    <Input label="Weight (kg)" type="number" min="30" max="300" step="any"
      value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

type ImperialInputProps = Omit<MeasurementInputProps, "unitSystem">;

function ImperialHeightInput({ value, onChange }: ImperialInputProps) {
  const [draft, setDraft] = useState(() => {
    if (!value) return { feet: "", inches: "" };
    const { feet, inches } = cmToFeetInches(parseFloat(value));
    return { feet: String(feet), inches: String(inches) };
  });

  const update = (next: typeof draft) => {
    setDraft(next);
    const isEmpty = !next.feet && !next.inches;
    onChange(isEmpty ? "" : String(feetInchesToCm(Number(next.feet), Number(next.inches))));
  };

  return (
    <div className="flex gap-3">
      <Input label="Height (ft)" type="number" min="3" max="8" step="1" required={!!draft.inches}
        value={draft.feet} onChange={(e) => update({ ...draft, feet: e.target.value })} />
      <Input label="Height (in)" type="number" min="0" max="11.9" step="any"
        value={draft.inches} onChange={(e) => update({ ...draft, inches: e.target.value })} />
    </div>
  );
}

function ImperialWeightInput({ value, onChange }: ImperialInputProps) {
  const [draft, setDraft] = useState(value ? String(kgToLb(parseFloat(value))) : "");
  return (
    <Input label="Weight (lb)" type="number" min="67" max="661" step="any"
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange(e.target.value ? String(lbToKg(parseFloat(e.target.value))) : "");
      }} />
  );
}
