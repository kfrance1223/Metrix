// Backdated entries have no real time of day, so labels are day-level, not "2h ago".

"use client";

import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatValue } from "@/lib/history";
import { getPeriodForDate } from "@/lib/periods";
import type { ActivityFeedItem } from "@/types";

interface RecentActivityProps {
  items: ActivityFeedItem[];
  timeZone: string;
}

function formatDay(iso: string, timeZone: string): string {
  const date = new Date(iso);
  const today = getPeriodForDate("daily", new Date(), timeZone).start;
  const day = getPeriodForDate("daily", date, timeZone).start;
  const diffDays = Math.round((today.getTime() - day.getTime()) / 86_400_000);

  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return date.toLocaleDateString(undefined, { weekday: "short", timeZone });
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone });
}

export default function RecentActivity({ items, timeZone }: RecentActivityProps) {
  const currency = useCurrency();
  return (
    <section className="rounded-2xl border border-card-border bg-card p-5">
      <h2 className="mb-2 text-base font-semibold text-foreground">
        Recent activity
      </h2>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing logged in the last 30 days.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-card-border/60">
          {items.map((item) => (
            <li key={item.entryId} className="flex items-center gap-3 py-2.5">
              <span
                aria-hidden
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: item.metricColor }}
              />
              <span className="text-sm text-foreground truncate">
                {item.submetricName}
              </span>
              <span className="text-sm font-medium text-foreground/90 ml-auto shrink-0">
                {formatValue(item.value, item.unitType, item.unitLabel, currency)}
              </span>
              <span
                className="text-xs text-muted-foreground w-16 text-right shrink-0"
                suppressHydrationWarning
              >
                {formatDay(item.recordedAt, timeZone)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
