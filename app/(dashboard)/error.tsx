"use client";

import ErrorMessage from "@/components/feedback/ErrorMessage";

interface ErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function DashboardError({ error, unstable_retry }: ErrorProps) {
  return <ErrorMessage error={error} onRetry={unstable_retry} />;
}
