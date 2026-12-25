import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  filterCurrentPeriod,
  aggregateEntries,
  computeSubmetricScore,
  computeMetricScore,
} from "@/lib/scoring";
import { getTimeZone } from "@/lib/server-time-zone";
import { computeSubmetricStreak, computeTrend } from "@/lib/insights";
import { computeDailyValues, computeScoreHistory } from "@/lib/history";
import LogEntryButton from "@/components/metrics/LogEntryButton";
import MetricDetailClient from "@/components/metrics/MetricDetailClient";
import EntryList from "@/components/metrics/EntryList";
import type { MetricWithScore, Submetric, SubmetricEntry, SubmetricWithScore } from "@/types";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function MetricDetailPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const timeZone = await getTimeZone();

  const { data: metric, error: metricError } = await supabase
    .from("metrics")
    .select("*, submetrics(*)")
    .eq("id", id)
    .single();

  if (metricError || !metric) {
    notFound();
  }

  const submetrics: Submetric[] = [...(metric.submetrics || [])].sort(
    (a, b) => a.sort_order - b.sort_order
  );
  const submetricIds = submetrics.map((s) => s.id);

  let allEntries: SubmetricEntry[] = [];
  let entriesFailed = false;
  if (submetricIds.length > 0) {
    const { data, error: entriesError } = await supabase
      .from("submetric_entries")
      .select("*")
      .in("submetric_id", submetricIds)
      .order("recorded_at", { ascending: false });

    if (entriesError) {
      console.error("Failed to fetch entries:", entriesError);
      entriesFailed = true;
    } else {
      allEntries = data || [];
    }
  }

  const submetricsWithData: SubmetricWithScore[] = submetrics.map(
    (submetric) => {
      const submetricEntries = allEntries.filter((e) => e.submetric_id === submetric.id);
      const currentPeriodEntries = filterCurrentPeriod(
        submetricEntries,
        submetric.tracking_period,
        timeZone
      );
      const currentPeriodValue = aggregateEntries(currentPeriodEntries, submetric.aggregation_type);
      const score = computeSubmetricScore(submetric, currentPeriodValue);

      const withScore: SubmetricWithScore = {
        ...submetric,
        currentPeriodValue,
        score,
        entries: submetricEntries,
      };
      withScore.streak = computeSubmetricStreak(withScore, submetricEntries, timeZone);
      return withScore;
    }
  );

  const metricWithScore: MetricWithScore = {
    ...metric,
    submetrics: submetricsWithData,
    score: computeMetricScore(submetricsWithData),
  };

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <Link
          href="/metrics"
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} aria-hidden />
          Metrics
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="flex min-w-0 items-center gap-3 text-2xl font-semibold text-foreground">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: metric.color }}
            />
            <span className="truncate">{metric.name}</span>
          </h1>
          {submetricsWithData.length > 0 && <LogEntryButton submetrics={submetricsWithData} />}
        </div>
      </header>

      {entriesFailed ? (
        <p role="alert" className="rounded-2xl border border-card-border bg-card p-8 text-center text-foreground">
          Your entries couldn&apos;t be loaded. Refresh the page to try again.
        </p>
      ) : submetricsWithData.length > 0 ? (
        <MetricDetailClient
          metric={metricWithScore}
          scoreHistory={computeScoreHistory(submetricsWithData, timeZone)}
          items={submetricsWithData.map((submetric) => ({
            submetric,
            points: computeDailyValues(submetric, timeZone),
            trend: computeTrend(submetric, timeZone),
            history: <EntryList submetric={submetric} timeZone={timeZone} />,
          }))}
        />
      ) : (
        <div className="rounded-2xl border border-card-border bg-card p-8 text-center">
          <p className="text-foreground">No items tracked yet</p>
          <Link href="/metrics" className="mt-2 inline-block text-sm font-medium text-accent hover:underline">
            Add an item on the Metrics page
          </Link>
        </div>
      )}
    </div>
  );
}
