import type { ReactNode } from "react";

export function SkeletonBlock({ className }: { className: string }) {
  return <div className={`rounded-lg bg-foreground/10 ${className}`} />;
}

export function SkeletonCard({ className = "", children }: { className?: string; children?: ReactNode }) {
  return (
    <div className={`rounded-2xl border border-card-border bg-card p-5 ${className}`}>{children}</div>
  );
}

/** Wraps a loading.tsx skeleton: announces loading and hides the placeholder shapes. */
export function LoadingScreen({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="animate-pulse motion-reduce:animate-none">{children}</div>
    </div>
  );
}
