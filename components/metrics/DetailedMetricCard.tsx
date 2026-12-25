"use client";

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip,
} from "recharts";
import type { DayPoint } from "@/lib/history";

interface DetailedMetricCardProps {
  metricId: string;
  color: string;
  score: number; // 0.0 to 1.0
  history: DayPoint[];
}

/** Current score for a metric, with its daily score over the selected range. */
export default function DetailedMetricCard({
  metricId, color, score, history,
}: DetailedMetricCardProps) {
  const gradientId = `score-fill-${metricId}`;

  return (
    <section className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
      <h2 className="text-sm text-muted-foreground">Current score</h2>
      <p className="mt-1 text-4xl font-semibold tabular-nums text-foreground">
        {Math.round(score * 100)}%
      </p>

      <div className="mt-6 h-56">
        {history.some((d) => d.value !== null) ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--card-border)" vertical={false} />
              <XAxis dataKey="label" minTickGap={32} axisLine={false} tickLine={false}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <YAxis domain={[0, 100]} ticks={[0, 50, 100]} width={44} axisLine={false} tickLine={false}
                tickFormatter={(v) => `${v}%`}
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
              <Tooltip
                formatter={(value) => [`${value}%`, "Score"]}
                itemStyle={{ color: "var(--foreground)" }}
                contentStyle={{
                  backgroundColor: "var(--card-bg)",
                  border: "1px solid var(--card-border)",
                  borderRadius: 8,
                  color: "var(--foreground)",
                  fontSize: 12,
                }}
              />
              <Area type="linear" dataKey="value" stroke={color} strokeWidth={2}
                fill={`url(#${gradientId})`} connectNulls={false} isAnimationActive={false}
                dot={{ fill: color, r: history.length > 30 ? 1.5 : 3, strokeWidth: 0 }}
                activeDot={{ r: 5 }} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Nothing logged in this range.
          </p>
        )}
      </div>
    </section>
  );
}
