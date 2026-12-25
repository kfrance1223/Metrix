// Pure functions: chart series and trends for the metric detail page.

import { aggregateEntries, computeMetricScore, computeSubmetricScore } from "./scoring";
import { getPeriodForDate } from "./insights";
import type { SubmetricEntry, SubmetricWithScore, UnitType } from "@/types";

export const HISTORY_DAYS = 90;

/** One day on a chart. `value` is null when there is nothing to plot. */
export interface DayPoint {
  label: string;
  value: number | null;
}

function lastDays(count: number, now: Date): Date[] {
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (count - 1 - i));
    return day;
  });
}

function dayLabel(day: Date): string {
  return day.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function entriesBetween(entries: SubmetricEntry[], start: Date, end: Date): SubmetricEntry[] {
  return entries.filter((e) => {
    const t = new Date(e.recorded_at).getTime();
    return t >= start.getTime() && t < end.getTime();
  });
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
  days = HISTORY_DAYS,
  now = new Date()
): DayPoint[] {
  const items = submetrics.map((submetric) => ({ submetric, since: trackedSince(submetric) }));

  return lastDays(days, now).map((day) => {
    let loggedWeight = 0;
    let totalWeight = 0;
    const scored: SubmetricWithScore[] = [];

    for (const { submetric, since } of items) {
      const { start, end } = getPeriodForDate(submetric.tracking_period, day);
      if (end.getTime() <= since) continue; // not tracked yet

      const entries = entriesBetween(submetric.entries, start, end);
      totalWeight += submetric.weight;
      if (entries.length > 0) loggedWeight += submetric.weight;
      const value = aggregateEntries(entries, submetric.aggregation_type);
      scored.push({ ...submetric, score: computeSubmetricScore(submetric, value) });
    }

    return {
      label: dayLabel(day),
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
  days = HISTORY_DAYS,
  now = new Date()
): DayPoint[] {
  return lastDays(days, now).map((day) => {
    const { start, end } = getPeriodForDate("daily", day);
    const entries = entriesBetween(submetric.entries, start, end);
    return {
      label: dayLabel(day),
      value: entries.length > 0 ? aggregateEntries(entries, submetric.aggregation_type) : null,
    };
  });
}

/**
 * Score change in points against the same point in the previous period, so a week in
 * progress isn't compared with a finished one. Null unless both sides have entries.
 */
export function computeTrend(submetric: SubmetricWithScore, now = new Date()): number | null {
  const current = getPeriodForDate(submetric.tracking_period, now);
  const previous = getPeriodForDate(
    submetric.tracking_period,
    new Date(current.start.getTime() - 1)
  );
  const elapsed = now.getTime() - current.start.getTime();
  const previousEnd = new Date(
    Math.min(previous.start.getTime() + elapsed + 1, previous.end.getTime())
  );

  const currentEntries = entriesBetween(submetric.entries, current.start, current.end);
  const previousEntries = entriesBetween(submetric.entries, previous.start, previousEnd);
  if (currentEntries.length === 0 || previousEntries.length === 0) return null;

  const score = (entries: SubmetricEntry[]) =>
    computeSubmetricScore(submetric, aggregateEntries(entries, submetric.aggregation_type));
  return Math.round((score(currentEntries) - score(previousEntries)) * 100);
}

/** Format a value in its item's unit, e.g. "8,000 steps", "$120", "Done". */
export function formatValue(value: number, unitType: UnitType, unitLabel: string | null): string {
  if (unitType === "boolean") return value >= 1 ? "Done" : "Not done";
  const number = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (unitType === "currency") return `${unitLabel ?? "$"}${number}`;
  if (unitType === "percentage") return `${number}%`;
  return unitLabel ? `${number} ${unitLabel}` : number;
}
