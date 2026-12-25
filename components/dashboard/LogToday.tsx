"use client";

import { useState } from "react";
import LogEntryButton from "@/components/metrics/LogEntryButton";
import MarkDoneButton from "@/components/metrics/MarkDoneButton";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatProgress } from "@/lib/history";
import type { MetricWithScore, TrackingPeriod } from "@/types";

const VISIBLE_COUNT = 5;

const PERIOD_ORDER: Record<TrackingPeriod, number> = { daily: 0, weekly: 1, monthly: 2 };

interface LogTodayProps {
  metrics: MetricWithScore[];
}

/** Items still below target, daily ones first. */
export default function LogToday({ metrics }: LogTodayProps) {
  const currency = useCurrency();
  const [showAll, setShowAll] = useState(false);

  const items = metrics.flatMap((metric) =>
    metric.submetrics.map((submetric) => ({ submetric, color: metric.color }))
  );
  if (items.length === 0) return null;

  const allSubmetrics = items.map((item) => item.submetric);
  const remaining = items
    .filter(({ submetric }) => submetric.score < 1)
    .sort(
      (a, b) =>
        PERIOD_ORDER[a.submetric.tracking_period] - PERIOD_ORDER[b.submetric.tracking_period]
    );
  const visible = showAll ? remaining : remaining.slice(0, VISIBLE_COUNT);

  return (
    <section className="rounded-2xl border border-card-border bg-card p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-foreground">Log today</h2>
        <LogEntryButton submetrics={allSubmetrics} />
      </div>

      {remaining.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">Everything is on target.</p>
      ) : (
        <ul className="divide-y divide-card-border">
          {visible.map(({ submetric, color }) => (
            <li key={submetric.id} className="flex min-h-14 items-center gap-3 py-2">
              <span aria-hidden className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: color }} />
              <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
                <p className="truncate text-sm font-medium text-foreground">{submetric.name}</p>
                <p className="text-sm text-muted-foreground">{formatProgress(submetric, currency)}</p>
              </div>
              {submetric.unit_type === "boolean" ? (
                <MarkDoneButton submetric={submetric} />
              ) : (
                <LogEntryButton submetrics={allSubmetrics} submetric={submetric} />
              )}
            </li>
          ))}
        </ul>
      )}

      {remaining.length > VISIBLE_COUNT && (
        <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}
          className="mt-2 cursor-pointer py-1 text-sm font-medium text-foreground hover:underline">
          {showAll ? "Show fewer" : `Show ${remaining.length - VISIBLE_COUNT} more`}
        </button>
      )}
    </section>
  );
}
