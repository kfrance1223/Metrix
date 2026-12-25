import Link from "next/link";
import ProgressBar from "./ProgressBar";
import { getTopSubmetricsByWeight } from "@/lib/scoring";
import type { MetricWithScore } from "@/types";

interface MetricCardProps {
  metric: MetricWithScore;
}

const TOP_SUBMETRIC_COUNT = 3;

export default function MetricCard({ metric }: MetricCardProps) {
  const scorePercentage = Math.round(metric.score * 100);
  const topSubmetrics = getTopSubmetricsByWeight(metric.submetrics, TOP_SUBMETRIC_COUNT);

  return (
    <Link
      href={`/metrics/${metric.id}`}
      className="flex flex-col rounded-2xl border border-card-border bg-card p-5 transition-colors hover:border-foreground/25"
    >
      <div className="mb-3 flex items-center gap-3">
        <span
          aria-hidden
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: metric.color }}
        />
        <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-foreground">
          {metric.name}
        </h3>
        <span className="text-2xl font-semibold tabular-nums text-foreground">
          {scorePercentage}%
        </span>
      </div>

      <ProgressBar
        value={metric.score}
        color={metric.color}
        className="bg-foreground/10!"
        label={`${metric.name} score`}
      />

      <div className="mt-4 pt-4 border-t border-card-border flex flex-col gap-3">
        <p className="text-xs text-muted-foreground">
          Top drivers
        </p>
        {topSubmetrics.length > 0 ? (
          topSubmetrics.map(({ submetric, weightShare }) => (
            <div key={submetric.id} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-foreground/90 truncate">{submetric.name}</span>
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {Math.round(submetric.score * 100)}%
                  <span className="opacity-60"> · {Math.round(weightShare * 100)}% weight</span>
                </span>
              </div>
              <ProgressBar value={submetric.score} color={metric.color} className="h-1! bg-foreground/10!" />
            </div>
          ))
        ) : (
          <p className="text-xs text-muted-foreground">No items yet</p>
        )}
      </div>
    </Link>
  );
}
