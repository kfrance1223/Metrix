"use client";

import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatDate } from "@/lib/utils";
import { formatValue } from "@/lib/history";
import DeleteEntryButton from "@/components/metrics/DeleteEntryButton";
import type { SubmetricEntry, SubmetricWithScore } from "@/types";

const VISIBLE_COUNT = 5;

interface EntryListProps {
  submetric: SubmetricWithScore;
  timeZone: string;
}

export default function EntryList({ submetric, timeZone }: EntryListProps) {
  const currency = useCurrency();
  const sorted = [...submetric.entries].sort(
    (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
  );

  if (sorted.length === 0) {
    return <p className="py-2 text-sm text-muted-foreground">No entries logged yet.</p>;
  }

  const older = sorted.slice(VISIBLE_COUNT);

  const renderRows = (entries: SubmetricEntry[]) => (
    <ul className="divide-y divide-card-border">
      {entries.map((entry) => (
        <li key={entry.id} className="flex min-h-11 items-center gap-3 text-sm">
          <span className="w-14 shrink-0 text-muted-foreground">{formatDate(entry.recorded_at, timeZone)}</span>
          <span className="shrink-0 font-medium tabular-nums text-foreground">
            {formatValue(entry.value, submetric.unit_type, submetric.unit_label, currency)}
          </span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground" title={entry.note ?? undefined}>
            {entry.note}
          </span>
          <DeleteEntryButton entryId={entry.id} />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {renderRows(sorted.slice(0, VISIBLE_COUNT))}
      {older.length > 0 && (
        <details className="group border-t border-card-border">
          <summary className="cursor-pointer py-3 text-sm font-medium text-foreground hover:underline">
            <span className="group-open:hidden">Show {older.length} older</span>
            <span className="hidden group-open:inline">Hide older</span>
          </summary>
          {renderRows(older)}
        </details>
      )}
    </>
  );
}
