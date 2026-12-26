"use client";

import ErrorMessage from "@/components/feedback/ErrorMessage";

interface ErrorProps {
  error: Error & { digest?: string };
  retry: () => void;
}

export default function DashboardError({ error, retry }: ErrorProps) {
  return <ErrorMessage error={error} onRetry={retry} />;
}
