import Link from "next/link";
import MetricCard from "@/components/metrics/MetricCard";
import type { MetricWithScore } from "@/types";

interface YourMetricsGridProps {
  metrics: MetricWithScore[];
}

export default function YourMetricsGrid({ metrics }: YourMetricsGridProps) {
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold text-foreground">Your metrics</h2>

      {metrics.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((metric) => (
            <MetricCard key={metric.id} metric={metric} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-card-border bg-card flex flex-col items-center justify-center h-48">
          <p className="text-foreground/80 mb-2">No metrics yet</p>
          <p className="text-muted-foreground text-sm mb-3">
            Set up your life metrics to start tracking.
          </p>
          <Link
            href="/metrics"
            className="text-accent hover:text-accent-light text-sm font-medium transition-colors"
          >
            Go to Metrics &rarr;
          </Link>
        </div>
      )}
    </section>
  );
}
