"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { Check } from "lucide-react";
import Button from "@/components/ui/Button";
import OnboardingHeader from "./OnboardingHeader";
import { createMetricsFromTemplates } from "@/lib/actions";
import { ONBOARDING_TEMPLATES } from "@/lib/onboarding-templates";

export default function OnboardingClient() {
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<Set<string>>(
    new Set(ONBOARDING_TEMPLATES.map((t) => t.name))
  );
  const [error, setError] = useState<string | null>(null);

  const toggle = (name: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  };

  // The action redirects: to the profile step, or to the dashboard when skipping.
  const submit = (names: Set<string>) => {
    setError(null);
    startTransition(async () => {
      try {
        await createMetricsFromTemplates(ONBOARDING_TEMPLATES.filter((t) => names.has(t.name)));
      } catch (err) {
        unstable_rethrow(err);
        console.error(err);
        setError("Couldn't set up your metrics. Try again.");
      }
    });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <OnboardingHeader
        step="Step 1 of 2"
        title="What do you want to track?"
        description="Pick the metrics to start with. You can change them later."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ONBOARDING_TEMPLATES.map((template) => {
          const isSelected = selected.has(template.name);
          return (
            <button key={template.name} type="button" onClick={() => toggle(template.name)}
              aria-pressed={isSelected}
              className={`flex cursor-pointer flex-col rounded-2xl border bg-card p-5 text-left transition-colors ${
                isSelected ? "border-accent" : "border-card-border hover:border-foreground/25"
              }`}>
              <span className="flex w-full items-center gap-3">
                <span aria-hidden className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: template.color }} />
                <span className="flex-1 text-base font-semibold text-foreground">{template.name}</span>
                <span aria-hidden
                  className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
                    isSelected ? "border-accent bg-accent text-accent-foreground" : "border-input-border"
                  }`}>
                  {isSelected && <Check size={14} strokeWidth={3} />}
                </span>
              </span>
              <span className="mt-2 text-sm text-muted-foreground">
                {template.submetrics.map((s) => s.name).join(", ")}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" type="button" onClick={() => submit(new Set())} disabled={isPending}>
          Skip for now
        </Button>
        <Button type="button" onClick={() => submit(selected)}
          disabled={isPending || selected.size === 0}>
          {isPending ? "Setting up…" : "Continue"}
        </Button>
      </div>
    </div>
  );
}
