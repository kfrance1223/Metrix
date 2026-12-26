import { LoadingScreen, SkeletonBlock, SkeletonCard } from "@/components/feedback/Skeleton";

export default function Loading() {
  return (
    <LoadingScreen className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <SkeletonBlock className="h-8 w-28" />
        <SkeletonBlock className="h-9 w-32 rounded-full" />
      </div>
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <SkeletonCard key={i}>
            <div className="mb-6 flex justify-between">
              <SkeletonBlock className="h-6 w-32" />
              <SkeletonBlock className="h-6 w-12" />
            </div>
            <SkeletonBlock className="mb-4 h-8 w-full" />
            <SkeletonBlock className="h-8 w-full" />
          </SkeletonCard>
        ))}
      </div>
    </LoadingScreen>
  );
}
