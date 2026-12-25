import Link from "next/link";

export default function MetricNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-card-border bg-card p-8 text-center">
      <h1 className="text-lg font-semibold text-foreground">Metric not found</h1>
      <p className="mt-1 text-sm text-muted-foreground">It may have been deleted.</p>
      <Link href="/metrics" className="mt-4 inline-block text-sm font-medium text-foreground underline">
        See all metrics
      </Link>
    </div>
  );
}
