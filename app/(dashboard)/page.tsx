// Entries are fetched for 30 days so charts have data; scores use only the current period.

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  filterCurrentPeriod,
  aggregateEntries,
  computeSubmetricScore,
  computeMetricScore,
  computeOverallScore,
} from "@/lib/scoring";
import { getEntryWindowStart } from "@/lib/periods";
import { getTimeZone } from "@/lib/server-time-zone";
import {
  computeSubmetricStreak,
  generateDashboardInsights,
  generateProgressionRecommendations,
  countTodayHits,
  computeDailyStreak,
  getRecentActivityFeed,
} from "@/lib/insights";
import DashboardClient from "@/components/metrics/DashboardClient";
import { getPersonalizedRecommendations, getUserProfile } from "@/lib/actions";
import type { Metric, MetricWithScore, Submetric } from "@/types";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: metrics, error: metricsError } = await supabase
    .from("metrics")
    .select("*, submetrics(*)")
    .order("sort_order");

  if (metricsError) {
    throw new Error(`Failed to fetch metrics: ${metricsError.message}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (metrics.length === 0 && user && !user.user_metadata?.onboarding_completed) {
    redirect("/onboarding");
  }

  const timeZone = await getTimeZone();
  const chartCutoffISO = getEntryWindowStart(timeZone).toISOString();

  const metricsWithScores: MetricWithScore[] = await Promise.all(
    metrics.map(async (metric: Metric & { submetrics: Submetric[] }) => {
      const submetricsWithScores = await Promise.all(
        metric.submetrics.map(async (submetric) => {
          const { data: allEntries, error: entriesError } = await supabase
            .from("submetric_entries")
            .select("*")
            .eq("submetric_id", submetric.id)
            .gte("recorded_at", chartCutoffISO)
            .order("recorded_at");

          if (entriesError) {
            throw new Error(`Failed to fetch entries: ${entriesError.message}`);
          }

          const periodEntries = filterCurrentPeriod(
            allEntries || [],
            submetric.tracking_period,
            timeZone
          );

          const currentPeriodValue = aggregateEntries(
            periodEntries,
            submetric.aggregation_type
          );
          const score = computeSubmetricScore(
            submetric,
            currentPeriodValue
          );

          return {
            ...submetric,
            currentPeriodValue,
            score,
            entries: allEntries || [], // full 30-day range for charts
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

  for (const metric of metricsWithScores) {
    for (const sub of metric.submetrics) {
      sub.streak = computeSubmetricStreak(sub, sub.entries, timeZone);
    }
  }

  const overallScore = computeOverallScore(metricsWithScores);
  const insights = generateDashboardInsights(metricsWithScores, timeZone);
  const recommendations = generateProgressionRecommendations(metricsWithScores, timeZone);

  const [personalizedRecs, profile] = await Promise.all([
    getPersonalizedRecommendations().catch(() => []),
    getUserProfile().catch(() => null),
  ]);

  // Greeting name: profile first name, else first word of auth full_name.
  // No email fallback — an address's local-part is rarely the person's name.
  const displayName: string | null =
    profile?.first_name ||
    user?.user_metadata?.full_name?.split(" ")[0] ||
    null;

  const stats = {
    overallScore,
    hitRatio: countTodayHits(metricsWithScores),
    metricCount: metricsWithScores.length,
    dailyStreak: computeDailyStreak(metricsWithScores, timeZone),
  };
  const activity = getRecentActivityFeed(metricsWithScores, 8);

  return (
    <DashboardClient
      displayName={displayName}
      timeZone={timeZone}
      initialMetrics={metricsWithScores}
      stats={stats}
      activity={activity}
      insights={insights}
      recommendations={recommendations}
      personalizedRecommendations={personalizedRecs}
      hasProfile={!!profile}
    />
  );
}
