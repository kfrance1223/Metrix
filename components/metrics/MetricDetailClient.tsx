"use client";

import { useState, type ReactNode } from "react";
import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { ArrowDown, ArrowUp } from "lucide-react";
import DetailedMetricCard from "./DetailedMetricCard";
import LogEntryButton from "./LogEntryButton";
import MetricChart from "./MetricChart";
import ProgressBar from "./ProgressBar";
import StreakBadge from "./StreakBadge";
import { formatValue, type DayPoint } from "@/lib/history";
import type { MetricWithScore, SubmetricWithScore, TrackingPeriod } from "@/types";

const RANGE_OPTIONS = [7, 30, 90];

const PERIOD_LABELS: Record<TrackingPeriod, { current: string; previous: string }> = {
  daily: { current: "today", previous: "vs this time yesterday" },
  weekly: { current: "this week", previous: "vs this point last week" },
  monthly: { current: "this month", previous: "vs this point last month" },
};

export interface SubmetricDetail {
  submetric: SubmetricWithScore;
  points: DayPoint[];
  trend: number | null;
  history: ReactNode; // rendered on the server
}

interface MetricDetailClientProps {
  metric: MetricWithScore;
  scoreHistory: DayPoint[];
  items: SubmetricDetail[];
}

function Trend({ points, period }: { points: number; period: TrackingPeriod }) {
  const Icon = points > 0 ? ArrowUp : ArrowDown;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {points !== 0 && <Icon size={12} aria-hidden />}
      {points === 0 ? "No change" : `${points > 0 ? "Up" : "Down"} ${Math.abs(points)} pts`}{" "}
      {PERIOD_LABELS[period].previous}
    </span>
  );
}

export default function MetricDetailClient({
  metric, scoreHistory, items,
}: MetricDetailClientProps) {
  const [rangeDays, setRangeDays] = useState(30);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <ToggleButtonGroup
          size="sm"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[String(rangeDays)]}
          onSelectionChange={(keys) => {
            const next = Array.from(keys)[0];
            if (next !== undefined) setRangeDays(Number(next));
          }}
          aria-label="Date range for all charts"
        >
          {RANGE_OPTIONS.map((days, i) => (
            <ToggleButton key={days} id={String(days)}>
              {i > 0 && <ToggleButtonGroup.Separator />}
              {days} days
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>

      <DetailedMetricCard
        metricId={metric.id}
        color={metric.color}
        score={metric.score}
        history={scoreHistory.slice(-rangeDays)}
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        {items.map(({ submetric, points, trend, history }) => {
          const { unit_type, unit_label, target_value, tracking_period } = submetric;
          const current = formatValue(submetric.currentPeriodValue, unit_type, unit_label);
          const isNumber = unit_type === "number" || unit_type === "time";
          const progress =
            unit_type === "boolean"
              ? current
              : `${isNumber ? formatValue(submetric.currentPeriodValue, unit_type, null) : current} of ${formatValue(target_value, unit_type, unit_label)}`;

          return (
            <section key={submetric.id}
              className="min-w-0 rounded-2xl border border-card-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <span className="truncate">{submetric.name}</span>
                    <StreakBadge streak={submetric.streak} />
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {progress} {PERIOD_LABELS[tracking_period].current}
                  </p>
                </div>
                <LogEntryButton
                  submetrics={items.map((item) => item.submetric)}
                  submetric={submetric}
                />
              </div>

              <div className="mt-4 mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="text-xl font-semibold tabular-nums text-foreground">
                  {Math.round(submetric.score * 100)}%
                </span>
                {trend !== null && <Trend points={trend} period={tracking_period} />}
              </div>
              <ProgressBar value={submetric.score} color={metric.color}
                className="bg-foreground/10!" label={`${submetric.name} score`} />

              <div className="mt-5">
                <MetricChart submetric={submetric} points={points.slice(-rangeDays)}
                  color={metric.color} />
              </div>

              <div className="mt-5 border-t border-card-border pt-4">
                <h3 className="mb-1 text-sm font-medium text-foreground">History</h3>
                {history}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
