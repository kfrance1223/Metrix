"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import MetricAccordion from "./MetricAccordion";
import MetricForm from "./MetricForm";
import type { MetricWithScore } from "@/types";

interface MetricsPageClientProps {
  metrics: MetricWithScore[];
}

export default function MetricsPageClient({ metrics }: MetricsPageClientProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const closeForm = () => setIsFormOpen(false);

  return (
    <div className="mx-auto max-w-3xl">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-foreground">Metrics</h1>
        <Button onPress={() => setIsFormOpen(true)}>
          <Plus size={16} aria-hidden />
          New metric
        </Button>
      </header>

      {metrics.length === 0 ? (
        <div className="rounded-2xl border border-card-border bg-card p-8 text-center">
          <p className="text-foreground">No metrics yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create one, such as Fitness, then add the items you want to track.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {metrics.map((metric) => (
            <MetricAccordion key={metric.id} metric={metric} />
          ))}
        </div>
      )}

      <Modal isOpen={isFormOpen} onClose={closeForm} title="New metric">
        <MetricForm onClose={closeForm} onSubmit={closeForm} />
      </Modal>
    </div>
  );
}
