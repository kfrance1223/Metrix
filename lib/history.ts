// Pure functions: chart series for the metric detail page, and value formatting.

import { aggregateEntries, computeMetricScore, computeSubmetricScore } from "./scoring";
import { entriesBetween } from "./insights";
import { currencySymbol, formatCurrency, usesProfileCurrency } from "./currency";
import { getPeriodForDate, type PeriodWindow } from "./periods";
import { formatDate } from "./utils";
import type { SubmetricWithScore, TrackingPeriod, UnitType } from "@/types";

export const HISTORY_DAYS = 90;

/** One day on a chart. `value` is null when there is nothing to plot. */
export interface DayPoint {
  label: string;
  value: number | null;
}

/** The last `count` calendar days in `timeZone`, oldest first. */
function lastDays(count: number, now: Date, timeZone: string): PeriodWindow[] {
  const days: PeriodWindow[] = [];
  let cursor = now;
  for (let i = 0; i < count; i++) {
    const day = getPeriodForDate("daily", cursor, timeZone);
    days.unshift(day);
    cursor = new Date(day.start.getTime() - 1);
  }
  return days;
}

/** When an item began counting: its creation, or its first entry if that was backdated. */
function trackedSince(submetric: SubmetricWithScore): number {
  return submetric.entries.reduce(
    (min, e) => Math.min(min, new Date(e.recorded_at).getTime()),
    new Date(submetric.created_at).getTime()
  );
}

/**
 * Metric score (0–100) for each day. Each item is scored over the tracking period
 * containing that day, with the same weighting as the headline score.
 * A day is null when less than half the weight was logged, so that forgetting to log
 * leaves a gap instead of looking like a collapse.
 */
export function computeScoreHistory(
  submetrics: SubmetricWithScore[],
  timeZone: string,
  days = HISTORY_DAYS,
  now = new Date()
): DayPoint[] {
  const items = submetrics.map((submetric) => ({ submetric, since: trackedSince(submetric) }));

  return lastDays(days, now, timeZone).map((day) => {
    let loggedWeight = 0;
    let totalWeight = 0;
    const scored: SubmetricWithScore[] = [];

    for (const { submetric, since } of items) {
      const { start, end } = getPeriodForDate(submetric.tracking_period, day.start, timeZone);
      if (end.getTime() <= since) continue; // not tracked yet

      const entries = entriesBetween(submetric.entries, start, end);
      totalWeight += submetric.weight;
      if (entries.length > 0) loggedWeight += submetric.weight;
      const value = aggregateEntries(entries, submetric.aggregation_type);
      scored.push({ ...submetric, score: computeSubmetricScore(submetric, value) });
    }

    return {
      label: formatDate(day.start.toISOString(), timeZone),
      value:
        loggedWeight > 0 && loggedWeight >= totalWeight / 2
          ? Math.round(computeMetricScore(scored) * 100)
          : null,
    };
  });
}

/** An item's own values per day, in its own unit. Days without entries are null. */
export function computeDailyValues(
  submetric: SubmetricWithScore,
  timeZone: string,
  days = HISTORY_DAYS,
  now = new Date()
): DayPoint[] {
  return lastDays(days, now, timeZone).map((day) => {
    const entries = entriesBetween(submetric.entries, day.start, day.end);
    return {
      label: formatDate(day.start.toISOString(), timeZone),
      value: entries.length > 0 ? aggregateEntries(entries, submetric.aggregation_type) : null,
    };
  });
}

/** Format a value in its item's unit, e.g. "8,000 steps", "$120", "Done". */
export function formatValue(
  value: number, unitType: UnitType, unitLabel: string | null, currency: string | null
): string {
  if (unitType === "boolean") return value >= 1 ? "Done" : "Not done";
  if (unitType === "currency" && usesProfileCurrency(unitLabel)) return formatCurrency(value, currency);
  const number = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (unitType === "currency") return `${unitLabel}${number}`;
  if (unitType === "percentage") return `${number}%`;
  return unitLabel ? `${number} ${unitLabel}` : number;
}

/** The unit to show beside an input for this item, or null if it has none. */
export function getInputUnit(
  unitType: UnitType, unitLabel: string | null, currency: string | null
): string | null {
  if (unitType === "percentage") return "%";
  if (unitType === "currency" && usesProfileCurrency(unitLabel)) return currencySymbol(currency) || null;
  return unitLabel || null;
}

const CURRENT_PERIOD: Record<TrackingPeriod, string> = {
  daily: "today",
  weekly: "this week",
  monthly: "this month",
};

/** Progress in the current period, e.g. "4,000 of 10,000 steps today", "Not done today". */
export function formatProgress(submetric: SubmetricWithScore, currency: string | null): string {
  const { unit_type, unit_label, target_value, currentPeriodValue, tracking_period } = submetric;
  const isNumber = unit_type === "number" || unit_type === "time";
  const current = formatValue(currentPeriodValue, unit_type, isNumber ? null : unit_label, currency);
  const progress =
    unit_type === "boolean"
      ? current
      : `${current} of ${formatValue(target_value, unit_type, unit_label, currency)}`;
  return `${progress} ${CURRENT_PERIOD[tracking_period]}`;
}
