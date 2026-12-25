/**
 * components/metrics/MetricChart.tsx
 *
 * Time-series line chart for a single metric.
 * Theme-aware with accent colors.
 */
"use client";

import {
  ComposedChart, Bar, Line, ReferenceLine, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import { formatValue, type DayPoint } from "@/lib/history";
import type { Submetric } from "@/types";

interface MetricChartProps {
  submetric: Submetric;
  points: DayPoint[];
  color: string;
}

/** One item's daily values in its own unit: bars for totals, a line for readings. */
export default function MetricChart({ submetric, points, color }: MetricChartProps) {
  const { unit_type, unit_label, aggregation_type, tracking_period, target_value } = submetric;
  const isBoolean = unit_type === "boolean";

  // A weekly or monthly total can't be compared with a single day's bar.
  const showTarget =
    !isBoolean && (tracking_period === "daily" || aggregation_type === "latest");

  if (!points.some((p) => p.value !== null)) {
    return (
      <p className="flex h-36 items-center justify-center text-sm text-muted-foreground">
        Nothing logged in this range.
      </p>
    );
  }

  return (
    <div className="h-36">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <XAxis dataKey="label" minTickGap={32} axisLine={false} tickLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <YAxis hide={isBoolean} width={44} axisLine={false} tickLine={false} tickCount={3}
            domain={isBoolean ? [0, 1] : [0, "auto"]}
            allowDataOverflow={isBoolean}
            tickFormatter={(v: number) =>
              v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 })}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
          <Tooltip
            cursor={{ fill: "var(--foreground)", fillOpacity: 0.05 }}
            formatter={(value) => [formatValue(Number(value), unit_type, unit_label), submetric.name]}
            itemStyle={{ color: "var(--foreground)" }}
            contentStyle={{
              backgroundColor: "var(--card-bg)",
              border: "1px solid var(--card-border)",
              borderRadius: 8,
              color: "var(--foreground)",
              fontSize: 12,
            }}
          />
          {showTarget && (
            <ReferenceLine y={target_value} ifOverflow="extendDomain" stroke="var(--muted-foreground)" strokeDasharray="4 4" />
          )}
          {aggregation_type === "sum" || isBoolean ? (
            <Bar dataKey="value" fill={color} radius={[3, 3, 0, 0]} maxBarSize={24}
              isAnimationActive={false} />
          ) : (
            <Line type="linear" dataKey="value" stroke={color} strokeWidth={2} connectNulls
              dot={{ fill: color, r: 3, strokeWidth: 0 }} activeDot={{ r: 5 }}
              isAnimationActive={false} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
