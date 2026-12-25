import type { OverviewStats as OverviewStatsData } from "@/types";

interface OverviewStatsProps {
  stats: OverviewStatsData;
}

export default function OverviewStats({ stats }: OverviewStatsProps) {
  const { overallScore, hitRatio, metricCount, dailyStreak } = stats;

  const items = [
    { label: "Overall score", value: `${Math.round(overallScore * 100)}%` },
    { label: "Items on target", value: `${hitRatio.hit} of ${hitRatio.total}` },
    { label: "Daily streak", value: `${dailyStreak} ${dailyStreak === 1 ? "day" : "days"}` },
    { label: "Metrics", value: `${metricCount}` },
  ];

  return (
    <section className="rounded-2xl border border-card-border bg-card p-5">
      <h2 className="sr-only">Overview</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        {items.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
