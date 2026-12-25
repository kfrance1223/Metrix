// Pure functions: everything derives from the entries passed in.

import { aggregateEntries, computeSubmetricScore, normalizeValue } from "./scoring";
import type {
  TrackingPeriod,
  SubmetricEntry,
  SubmetricWithScore,
  MetricWithScore,
  SubmetricStreak,
  DashboardInsight,
  ProgressionRecommendation,
  ActivityFeedItem,
} from "@/types";

// ── Period boundaries ────────────────────────────────────────────────

interface PeriodWindow {
  start: Date;
  end: Date;
}

/**
 * Returns period windows covering the entry date range, newest first.
 */
export function getPeriodBoundaries(
  period: TrackingPeriod,
  entries: SubmetricEntry[],
  referenceDate?: Date
): PeriodWindow[] {
  if (entries.length === 0) return [];

  const ref = referenceDate ? new Date(referenceDate) : new Date();
  const windows: PeriodWindow[] = [];

  const earliest = entries.reduce(
    (min, e) => {
      const d = new Date(e.recorded_at);
      return d < min ? d : min;
    },
    new Date(entries[0].recorded_at)
  );

  let cursor = new Date(ref);

  for (let safety = 0; safety < 365; safety++) {
    const { start, end } = getPeriodForDate(period, cursor);
    windows.push({ start, end });

    if (start <= earliest) break;

    cursor = new Date(start.getTime() - 1);
  }

  return windows;
}

export function getPeriodForDate(period: TrackingPeriod, date: Date): PeriodWindow {
  const d = new Date(date);

  if (period === "daily") {
    const start = new Date(d);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
  }

  if (period === "weekly") {
    const start = new Date(d);
    start.setDate(start.getDate() - start.getDay()); // Sunday
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    return { start, end };
  }

  // monthly
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return { start, end };
}

// ── Streaks ──────────────────────────────────────────────────────────

export function computeSubmetricStreak(
  submetric: SubmetricWithScore,
  entries: SubmetricEntry[],
  referenceDate?: Date
): SubmetricStreak {
  const result: SubmetricStreak = {
    submetricId: submetric.id,
    currentStreak: 0,
    longestStreak: 0,
    isActiveToday: false,
  };

  const windows = getPeriodBoundaries(
    submetric.tracking_period,
    entries,
    referenceDate
  );
  if (windows.length === 0) return result;

  function meetsTarget(periodEntries: SubmetricEntry[]): boolean {
    const aggregated = aggregateEntries(periodEntries, submetric.aggregation_type);
    if (submetric.unit_type === "boolean") {
      return aggregated >= 1;
    }
    return normalizeValue(aggregated, submetric.target_value, submetric.unit_type) >= 1.0;
  }

  // Check current (possibly incomplete) period
  const currentPeriodEntries = entries.filter((e) => {
    const d = new Date(e.recorded_at);
    return d >= windows[0].start && d < windows[0].end;
  });
  result.isActiveToday = currentPeriodEntries.length > 0 && meetsTarget(currentPeriodEntries);

  // Count streaks from most recent backwards
  let streakCounting = true;
  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (let i = 0; i < windows.length; i++) {
    const w = windows[i];
    const periodEntries = entries.filter((e) => {
      const d = new Date(e.recorded_at);
      return d >= w.start && d < w.end;
    });

    // Skip current incomplete period for streak counting — use isActiveToday instead
    if (i === 0) {
      if (result.isActiveToday) {
        currentStreak = 1;
        runningStreak = 1;
      } else {
        streakCounting = false;
      }
      continue;
    }

    const met = periodEntries.length > 0 && meetsTarget(periodEntries);

    if (met) {
      runningStreak++;
      if (streakCounting) currentStreak++;
    } else {
      longestStreak = Math.max(longestStreak, runningStreak);
      runningStreak = 0;
      streakCounting = false;
    }
  }
  longestStreak = Math.max(longestStreak, runningStreak);

  result.currentStreak = currentStreak;
  result.longestStreak = Math.max(longestStreak, currentStreak);

  return result;
}

// ── Trend ────────────────────────────────────────────────────────────

export function entriesBetween(entries: SubmetricEntry[], start: Date, end: Date): SubmetricEntry[] {
  return entries.filter((e) => {
    const t = new Date(e.recorded_at).getTime();
    return t >= start.getTime() && t < end.getTime();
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

// ── Overview stats ───────────────────────────────────────────────────

/**
 * Submetrics whose current-period target is met, over total submetrics.
 */
export function countTodayHits(
  metrics: MetricWithScore[]
): { hit: number; total: number } {
  const subs = metrics.flatMap((m) => m.submetrics);
  return { hit: subs.filter((s) => s.score >= 1).length, total: subs.length };
}

/**
 * Consecutive days on which every daily-tracking submetric hit its target.
 * Weekly/monthly submetrics are ignored. Today counts only once it is
 * already fully hit; otherwise the count starts from yesterday.
 * Bounded by the entry window passed in (30 days on the dashboard).
 */
export function computeDailyStreak(
  metrics: MetricWithScore[],
  referenceDate?: Date
): number {
  const dailySubs = metrics
    .flatMap((m) => m.submetrics)
    .filter((s) => s.tracking_period === "daily");
  if (dailySubs.length === 0) return 0;

  function metOn(sub: SubmetricWithScore, dayStart: Date): boolean {
    const dayEnd = new Date(dayStart);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const dayEntries = sub.entries.filter((e) => {
      const d = new Date(e.recorded_at);
      return d >= dayStart && d < dayEnd;
    });
    if (dayEntries.length === 0) return false;
    const aggregated = aggregateEntries(dayEntries, sub.aggregation_type);
    return normalizeValue(aggregated, sub.target_value, sub.unit_type) >= 1.0;
  }

  const cursor = referenceDate ? new Date(referenceDate) : new Date();
  cursor.setHours(0, 0, 0, 0);

  let streak = 0;
  if (dailySubs.every((s) => metOn(s, cursor))) streak = 1;
  cursor.setDate(cursor.getDate() - 1);

  for (let safety = 0; safety < 365; safety++) {
    if (!dailySubs.every((s) => metOn(s, cursor))) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

/**
 * Entries across all submetrics, newest first.
 */
export function getRecentActivityFeed(
  metrics: MetricWithScore[],
  limit = 8
): ActivityFeedItem[] {
  const items: ActivityFeedItem[] = metrics.flatMap((m) =>
    m.submetrics.flatMap((s) =>
      s.entries.map((e) => ({
        entryId: e.id,
        submetricName: s.name,
        metricColor: m.color,
        value: e.value,
        unitType: s.unit_type,
        unitLabel: s.unit_label,
        recordedAt: e.recorded_at,
      }))
    )
  );
  items.sort(
    (a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime()
  );
  return items.slice(0, limit);
}

// ── Dashboard Insights ───────────────────────────────────────────────

export function generateDashboardInsights(
  metrics: MetricWithScore[],
  referenceDate?: Date
): DashboardInsight[] {
  if (metrics.length === 0) return [];

  const candidates: DashboardInsight[] = [];

  const strongest = metrics.reduce((best, m) =>
    m.score > best.score ? m : best
  );
  if (strongest.score >= 0.7) {
    candidates.push({
      type: "strength",
      icon: "trophy",
      message: `${strongest.name} is your strongest category (${Math.round(strongest.score * 100)}%)`,
      metricId: strongest.id,
      priority: 2,
    });
  }

  for (const m of metrics) {
    if (m.score === 1) {
      candidates.push({
        type: "perfect",
        icon: "star",
        message: `Perfect score on ${m.name}!`,
        metricId: m.id,
        priority: 1,
      });
    }
  }

  // Declines, weighted across the items that have entries to compare
  for (const m of metrics) {
    const trends = m.submetrics.flatMap((sub) => {
      const points = computeTrend(sub, referenceDate);
      return points === null ? [] : [{ sub, points }];
    });
    const weightSum = trends.reduce((sum, t) => sum + t.sub.weight, 0);
    if (weightSum === 0) continue;

    const delta = trends.reduce((sum, t) => sum + t.points * t.sub.weight, 0) / weightSum;
    if (delta <= -15) {
      const worst = trends.reduce((w, t) => (t.points < w.points ? t : w));
      candidates.push({
        type: "decline",
        icon: "warning",
        message: `${m.name} is down ${Math.abs(Math.round(delta))} pts on the previous period. Check ${worst.sub.name}.`,
        metricId: m.id,
        priority: 3,
      });
    }
  }

  for (const m of metrics) {
    for (const sub of m.submetrics) {
      if (!sub.streak) continue;
      const threshold = sub.tracking_period === "daily" ? 5 : 3;
      if (sub.streak.currentStreak >= threshold) {
        const periodLabel =
          sub.tracking_period === "daily"
            ? "day"
            : sub.tracking_period === "weekly"
              ? "week"
              : "month";
        candidates.push({
          type: "streak_highlight",
          icon: "fire",
          message: `You've hit ${sub.name} every ${periodLabel} for ${sub.streak.currentStreak} ${periodLabel}s`,
          metricId: m.id,
          priority: 2,
        });
      }
    }
  }

  const belowHalf = metrics.filter((m) => m.score < 0.5);
  if (belowHalf.length >= 2) {
    candidates.push({
      type: "attention",
      icon: "target",
      message: `${belowHalf.length} metrics need attention`,
      priority: 4,
    });
  }

  // Sort by priority (lower = first) and return top 5
  candidates.sort((a, b) => a.priority - b.priority);
  return candidates.slice(0, 5);
}

// ── Progression Recommendations ──────────────────────────────────────

export function generateProgressionRecommendations(
  metrics: MetricWithScore[],
  referenceDate?: Date
): ProgressionRecommendation[] {
  const recs: ProgressionRecommendation[] = [];

  for (const metric of metrics) {
    for (const sub of metric.submetrics) {
      const windows = getPeriodBoundaries(
        sub.tracking_period,
        sub.entries,
        referenceDate
      );

      // Skip current period, use only completed periods
      const completedWindows = windows.slice(1);
      if (completedWindows.length < 2) continue;

      const recentWindows = completedWindows.slice(0, 4);

      const ratios: number[] = [];
      const aggregatedValues: number[] = [];

      for (const w of recentWindows) {
        const periodEntries = sub.entries.filter((e) => {
          const d = new Date(e.recorded_at);
          return d >= w.start && d < w.end;
        });

        if (periodEntries.length === 0) {
          ratios.push(0);
          aggregatedValues.push(0);
          continue;
        }

        const agg = aggregateEntries(periodEntries, sub.aggregation_type);
        aggregatedValues.push(agg);

        if (sub.unit_type === "boolean") {
          ratios.push(agg >= 1 ? 1 : 0);
        } else {
          ratios.push(sub.target_value > 0 ? agg / sub.target_value : 0);
        }
      }

      const exceededCount = ratios.filter((r) => r >= 1.0).length;
      const failedCount = ratios.filter((r) => r < 0.3).length;

      // Raise target: exceeded in ≥ 75% of periods (skip booleans)
      if (
        sub.unit_type !== "boolean" &&
        exceededCount / recentWindows.length >= 0.75
      ) {
        const avg = aggregatedValues.reduce((a, b) => a + b, 0) / aggregatedValues.length;
        // Round to a clean number
        const suggested = Math.round(avg / 5) * 5 || Math.round(avg);

        if (suggested > sub.target_value) {
          recs.push({
            submetricId: sub.id,
            submetricName: sub.name,
            metricName: metric.name,
            metricColor: metric.color,
            type: "raise_target",
            currentTarget: sub.target_value,
            suggestedTarget: suggested,
            message: `Consider raising your ${sub.name} target`,
            evidence: `Exceeded target ${exceededCount} of last ${recentWindows.length} ${sub.tracking_period === "daily" ? "days" : sub.tracking_period === "weekly" ? "weeks" : "months"}`,
          });
        }
      }

      // Lower target / attention: failed in ≥ 75% of periods
      if (failedCount / recentWindows.length >= 0.75) {
        recs.push({
          submetricId: sub.id,
          submetricName: sub.name,
          metricName: metric.name,
          metricColor: metric.color,
          type: "attention",
          currentTarget: sub.target_value,
          message: `${sub.name} target may be too ambitious`,
          evidence: `Below 30% of target ${failedCount} of last ${recentWindows.length} ${sub.tracking_period === "daily" ? "days" : sub.tracking_period === "weekly" ? "weeks" : "months"}`,
        });
      }
    }
  }

  return recs;
}
