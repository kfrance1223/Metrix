// Catches login page errors and failures in the dashboard layout itself.

"use client";

import ErrorMessage from "@/components/feedback/ErrorMessage";

interface ErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function RootError({ error, unstable_retry }: ErrorProps) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <ErrorMessage error={error} onRetry={unstable_retry} />
    </main>
  );
}
