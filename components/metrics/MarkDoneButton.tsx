"use client";

import { useState, useTransition } from "react";
import { Button } from "@heroui/react";
import { Check } from "lucide-react";
import { createSubmetricEntry } from "@/lib/actions";
import type { Submetric } from "@/types";

/** Yes/no items need no form: one tap logs them as done. */
export default function MarkDoneButton({ submetric }: { submetric: Submetric }) {
  const [isPending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  const handlePress = () => {
    setFailed(false);
    startTransition(async () => {
      try {
        await createSubmetricEntry({
          submetric_id: submetric.id,
          value: 1,
          recorded_at: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Failed to log entry:", err);
        setFailed(true);
      }
    });
  };

  return (
    <div className="flex shrink-0 items-center gap-2">
      {failed && <span role="alert" className="text-xs text-destructive">Couldn&apos;t save</span>}
      <Button size="sm" variant="outline" isDisabled={isPending} onPress={handlePress}
        aria-label={`Mark ${submetric.name} done`}>
        <Check size={16} aria-hidden />
        {isPending ? "Saving…" : "Done"}
      </Button>
    </div>
  );
}
