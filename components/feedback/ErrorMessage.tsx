"use client";

import { useEffect } from "react";
import { Button } from "@heroui/react";

interface ErrorMessageProps {
  error: Error & { digest?: string };
  onRetry: () => void;
}

/** Shared by the error.tsx boundaries. */
export default function ErrorMessage({ error, onRetry }: ErrorMessageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert"
      className="mx-auto max-w-md rounded-2xl border border-card-border bg-card p-8 text-center">
      <h1 className="text-lg font-semibold text-foreground">This page couldn&apos;t be loaded</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Check your connection and try again. Entries you&apos;ve already saved aren&apos;t affected.
      </p>
      <Button className="mt-5" onPress={onRetry}>Try again</Button>
      {error.digest && (
        <p className="mt-4 text-xs text-muted-foreground">Error code: {error.digest}</p>
      )}
    </div>
  );
}
