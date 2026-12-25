import { createClient } from "@/lib/supabase/server";
import {
  filterCurrentPeriod,
  aggregateEntries,
  computeSubmetricScore,
  computeMetricScore,
} from "@/lib/scoring";
import { getEntryWindowStart } from "@/lib/periods";
import { getTimeZone } from "@/lib/server-time-zone";
import MetricsPageClient from "@/components/metrics/MetricsPageClient";
import type { MetricWithScore } from "@/types";

export default async function MetricsPage() {
  const supabase = await createClient();

  const { data: metrics, error: metricsError } = await supabase
    .from("metrics")
    .select("*, submetrics(*)")
    .order("sort_order");

  if (metricsError || !metrics) {
    console.error("Failed to fetch metrics:", metricsError);
    return (
      <p role="alert" className="rounded-2xl border border-card-border bg-card p-8 text-center text-foreground">
        Your metrics couldn&apos;t be loaded. Refresh the page to try again.
      </p>
    );
  }

  const timeZone = await getTimeZone();
  const chartCutoffISO = getEntryWindowStart(timeZone).toISOString();

  const metricsWithScores: MetricWithScore[] = await Promise.all(
    metrics.map(async (metric: any) => {
      const submetricsWithScores = await Promise.all(
        (metric.submetrics || []).map(async (submetric: any) => {
          const { data: allEntries } = await supabase
            .from("submetric_entries")
            .select("*")
            .eq("submetric_id", submetric.id)
            .gte("recorded_at", chartCutoffISO)
            .order("recorded_at");

          const periodEntries = filterCurrentPeriod(
            allEntries || [],
            submetric.tracking_period,
            timeZone
          );

          const currentPeriodValue = aggregateEntries(
            periodEntries,
            submetric.aggregation_type
          );
          const score = computeSubmetricScore(submetric, currentPeriodValue);

          return {
            ...submetric,
            currentPeriodValue,
            score,
            entries: allEntries || [],
          };
        })
      );

      const score = computeMetricScore(submetricsWithScores);

      return {
        ...metric,
        submetrics: submetricsWithScores,
        score,
      };
    })
  );

  return <MetricsPageClient metrics={metricsWithScores} />;
}
