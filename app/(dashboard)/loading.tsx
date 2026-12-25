import { LoadingScreen, SkeletonBlock, SkeletonCard } from "@/components/feedback/Skeleton";

export default function Loading() {
  return (
    <LoadingScreen>
      <SkeletonBlock className="mb-2 h-8 w-56" />
      <SkeletonBlock className="mb-6 h-4 w-36" />
      <SkeletonCard className="mb-4 h-72" />
      <SkeletonCard className="mb-8 h-24" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard className="h-56" />
        <SkeletonCard className="h-56" />
        <SkeletonCard className="hidden h-56 lg:block" />
      </div>
    </LoadingScreen>
  );
}
