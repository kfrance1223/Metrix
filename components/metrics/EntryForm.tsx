"use client";

import { useState, type FormEvent } from "react";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { createSubmetricEntry } from "@/lib/actions";
import { getInputUnit } from "@/lib/history";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import type { Submetric } from "@/types";

interface EntryFormProps {
  submetrics: Submetric[];
  defaultSubmetricId?: string;
  onLogged?: () => void;
}

function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Today is stamped with the current time; other days use local noon so they keep their date. */
function toRecordedAt(date: string): string {
  return (date === todayISO() ? new Date() : new Date(`${date}T12:00:00`)).toISOString();
}

const selectClasses =
  "bg-input border border-input-border rounded-xl px-3 py-2 text-foreground focus:outline-none focus:border-accent/50 focus:ring-1 focus:ring-accent/20 transition-all duration-200";

export default function EntryForm({
  submetrics,
  defaultSubmetricId,
  onLogged,
}: EntryFormProps) {
  const currency = useCurrency();
  const [selectedSubmetricId, setSelectedSubmetricId] = useState(
    defaultSubmetricId ?? submetrics[0]?.id ?? ""
  );
  const [value, setValue] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedSubmetric = submetrics.find((s) => s.id === selectedSubmetricId);
  const isBoolean = selectedSubmetric?.unit_type === "boolean";
  const unit = selectedSubmetric &&
    getInputUnit(selectedSubmetric.unit_type, selectedSubmetric.unit_label, currency);
  const isBooleanChecked = value === "1";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const finalValue = isBoolean ? (isBooleanChecked ? 1 : 0) : parseFloat(value);
      await createSubmetricEntry({
        submetric_id: selectedSubmetricId,
        value: finalValue,
        recorded_at: toRecordedAt(date),
        note: note || undefined,
      });
      setValue("");
      setDate(todayISO());
      setNote("");
      onLogged?.();
    } catch (err) {
      console.error(err);
      setError("Couldn't save this entry. Try again.");
    } finally {
      setLoading(false);
    }
  };

  if (submetrics.length === 0) {
    return (
      <div className="rounded-2xl border border-card-border bg-card p-4">
        <p className="text-sm text-muted-foreground">No items to log. Add one first!</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted-foreground">Item</span>
        <select value={selectedSubmetricId}
          onChange={(e) => { setSelectedSubmetricId(e.target.value); setValue(""); }}
          className={selectClasses}>
          {submetrics.map((sub) => (
            <option key={sub.id} value={sub.id}>{sub.name}</option>
          ))}
        </select>
      </label>

      {isBoolean ? (
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={isBooleanChecked}
            onChange={(e) => setValue(e.target.checked ? "1" : "0")}
            className="w-4 h-4 rounded bg-input border border-input-border text-accent focus:outline-none focus:ring-1 focus:ring-accent/20" />
          <span className="text-sm text-muted-foreground">Done</span>
        </label>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label={`Value${unit ? ` (${unit})` : ""}`}
            type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} required />
          <Input label="Date" type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
      )}

      {isBoolean && (
        <Input label="Date" type="date" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} required />
      )}

      <Input label="Note (optional)" placeholder="e.g., morning session"
        value={note} onChange={(e) => setNote(e.target.value)} />

      {error && <p role="alert" className="text-destructive text-sm">{error}</p>}

      <Button variant="primary" type="submit" className="self-end"
        disabled={loading || (isBoolean ? false : !value)}>
        {loading ? "Logging..." : "Log"}
      </Button>
    </form>
  );
}
