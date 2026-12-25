"use client";

import DashboardHeader from "@/components/dashboard/DashboardHeader";
import OverviewStats from "@/components/dashboard/OverviewStats";
import YourMetricsGrid from "@/components/dashboard/YourMetricsGrid";
import RecentActivity from "@/components/dashboard/RecentActivity";
import LogToday from "@/components/dashboard/LogToday";
import InsightsPanel from "@/components/metrics/InsightsPanel";
import RecommendationsPanel from "@/components/metrics/RecommendationsPanel";
import PersonalizedRecommendationsPanel from "@/components/metrics/PersonalizedRecommendationsPanel";
import type {
  MetricWithScore,
  DashboardInsight,
  ProgressionRecommendation,
  TargetRecommendationWithContext,
  OverviewStats as OverviewStatsData,
  ActivityFeedItem,
} from "@/types";

interface DashboardClientProps {
  displayName: string | null;
  timeZone: string;
  initialMetrics: MetricWithScore[];
  stats: OverviewStatsData;
  activity: ActivityFeedItem[];
  insights: DashboardInsight[];
  recommendations: ProgressionRecommendation[];
  personalizedRecommendations: TargetRecommendationWithContext[];
  hasProfile: boolean;
}

export default function DashboardClient({
  displayName,
  timeZone,
  initialMetrics,
  stats,
  activity,
  insights,
  recommendations,
  personalizedRecommendations,
  hasProfile,
}: DashboardClientProps) {
  const metrics = initialMetrics;

  return (
    <>
      <DashboardHeader name={displayName} timeZone={timeZone} />

      {metrics.length === 0 ? (
        <YourMetricsGrid metrics={metrics} />
      ) : (
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <LogToday metrics={metrics} />
            <OverviewStats stats={stats} />
          </div>

          <YourMetricsGrid metrics={metrics} />

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <InsightsPanel insights={insights} />
            <RecentActivity items={activity} timeZone={timeZone} />
          </div>

          <PersonalizedRecommendationsPanel
            recommendations={personalizedRecommendations}
            hasProfile={hasProfile}
          />

          <RecommendationsPanel recommendations={recommendations} />
        </div>
      )}
    </>
  );
}
