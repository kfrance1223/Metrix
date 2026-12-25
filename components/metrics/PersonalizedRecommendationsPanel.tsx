// Profile-based targets. RecommendationsPanel shows the progression-based ones.

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import Button from "@/components/ui/Button";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatValue } from "@/lib/history";
import {
  acceptRecommendation,
  dismissRecommendation,
  acceptAllRecommendations,
} from "@/lib/actions";
import type { TargetRecommendationWithContext } from "@/types";

interface PersonalizedRecommendationsPanelProps {
  recommendations: TargetRecommendationWithContext[];
  hasProfile: boolean;
}

export default function PersonalizedRecommendationsPanel({
  recommendations: initialRecs,
  hasProfile,
}: PersonalizedRecommendationsPanelProps) {
  const currency = useCurrency();
  const [isPending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(true);
  const [recs, setRecs] = useState(initialRecs);
  const [error, setError] = useState<string | null>(null);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  if (!hasProfile) {
    return (
      <section className="flex flex-col items-start gap-4 rounded-2xl border border-card-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">Get personalized targets</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Fill in your profile and we&apos;ll suggest targets that fit you.
          </p>
        </div>
        <Link href="/profile"
          className="inline-flex min-h-10 shrink-0 items-center rounded-full border border-card-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5">
          Set up profile
        </Link>
      </section>
    );
  }

  if (recs.length === 0) return null;

  const handleAccept = (id: string) => {
    setError(null);
    setProcessingIds((prev) => new Set(prev).add(id));
    startTransition(async () => {
      try {
        await acceptRecommendation(id);
        setRecs((prev) => prev.filter((r) => r.id !== id));
      } catch (err) {
        console.error("Failed to accept recommendation:", err);
        setError("Couldn't change that target. Try again.");
      } finally {
        setProcessingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    });
  };

  const handleDismiss = (id: string) => {
    setError(null);
    setProcessingIds((prev) => new Set(prev).add(id));
    startTransition(async () => {
      try {
        await dismissRecommendation(id);
        setRecs((prev) => prev.filter((r) => r.id !== id));
      } catch (err) {
        console.error("Failed to dismiss recommendation:", err);
        setError("Couldn't dismiss that suggestion. Try again.");
      } finally {
        setProcessingIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    });
  };

  const handleAcceptAll = () => {
    setError(null);
    startTransition(async () => {
      try {
        await acceptAllRecommendations();
        setRecs([]);
      } catch (err) {
        console.error("Failed to accept all recommendations:", err);
        setError("Couldn't change your targets. Try again.");
      }
    });
  };

  return (
    <section>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}
              className="flex cursor-pointer items-center gap-2">
              Suggested targets
              <span className="text-sm font-normal text-muted-foreground">{recs.length}</span>
              <ChevronDown aria-hidden
                className={`size-4 text-muted-foreground transition-transform ${expanded ? "" : "-rotate-90"}`} />
            </button>
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Based on your profile. Accepting one changes that item&apos;s target, so its score may move.
          </p>
        </div>

        {expanded && recs.length > 1 && (
          <Button variant="ghost" onClick={handleAcceptAll} disabled={isPending} className="shrink-0">
            Accept all
          </Button>
        )}
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}

      {expanded && (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recs.map((rec) => {
            const isProcessing = processingIds.has(rec.id);
            const format = (value: number) => formatValue(value, rec.unit_type, rec.unit_label, currency);
            return (
              <li key={rec.id}
                className={`flex flex-col rounded-2xl border border-card-border bg-card p-5 ${isProcessing ? "opacity-60" : ""}`}>
                <h3 className="text-sm font-semibold text-foreground">{rec.submetric_name}</h3>
                <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">
                  <span aria-hidden className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: rec.metric_color }} />
                  {rec.metric_name}
                </p>

                <p className="mt-4 text-xl font-semibold tabular-nums text-foreground">
                  {format(rec.recommended_target)}
                </p>
                {rec.current_target != null && (
                  <p className="text-sm text-muted-foreground">Now {format(rec.current_target)}</p>
                )}

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{rec.reasoning}</p>

                <div className="mt-auto flex items-center gap-2 pt-4">
                  <button onClick={() => handleAccept(rec.id)} disabled={isProcessing}
                    aria-label={`Accept the ${rec.submetric_name} target`}
                    className="min-h-10 cursor-pointer rounded-full border border-card-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5 disabled:cursor-default disabled:opacity-50">
                    Accept
                  </button>
                  <Button variant="ghost" onClick={() => handleDismiss(rec.id)} disabled={isProcessing}
                    aria-label={`Dismiss the ${rec.submetric_name} target`}>
                    Dismiss
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
