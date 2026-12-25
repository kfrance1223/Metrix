import { LoadingScreen, SkeletonBlock, SkeletonCard } from "@/components/feedback/Skeleton";

export default function Loading() {
  return (
    <LoadingScreen className="mx-auto max-w-5xl">
      <SkeletonBlock className="mb-3 h-5 w-20" />
      <div className="mb-6 flex items-center justify-between">
        <SkeletonBlock className="h-8 w-40" />
        <SkeletonBlock className="h-9 w-28 rounded-full" />
      </div>
      <SkeletonBlock className="mb-4 ml-auto h-8 w-52 rounded-full" />
      <SkeletonCard className="mb-4 h-90" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <SkeletonCard className="h-96" />
        <SkeletonCard className="h-96" />
      </div>
    </LoadingScreen>
  );
}
