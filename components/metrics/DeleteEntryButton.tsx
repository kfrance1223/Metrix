/**
 * components/metrics/DeleteEntryButton.tsx
 *
 * Client Component button for deleting an entry.
 * Calls the deleteSubmetricEntry Server Action and refreshes the page.
 */

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { deleteSubmetricEntry } from "@/lib/actions";

interface DeleteEntryButtonProps {
  entryId: string;
}

export default function DeleteEntryButton({ entryId }: DeleteEntryButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleDelete = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        await deleteSubmetricEntry(entryId);
        router.refresh();
      } catch (err) {
        console.error("Failed to delete entry:", err);
        setFailed(true);
      }
    });
  };

  if (showConfirm) {
    return (
      <div className="flex shrink-0 items-center gap-1">
        {failed && <span role="alert" className="text-xs text-destructive">Couldn&apos;t delete</span>}
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="h-8 cursor-pointer rounded-md px-2 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"
        >
          {isPending ? "Deleting…" : "Delete"}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          disabled={isPending}
          className="h-8 cursor-pointer rounded-md px-2 text-xs text-muted-foreground hover:bg-foreground/5"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      disabled={isPending}
      className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
      aria-label="Delete entry"
    >
      <X size={14} aria-hidden />
    </button>
  );
}
