"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@heroui/react";
import { ChevronDown, Plus } from "lucide-react";
import { deleteMetric } from "@/lib/actions";
import ActionsMenu from "@/components/ui/ActionsMenu";
import ConfirmDeleteDialog from "@/components/ui/ConfirmDeleteDialog";
import Modal from "@/components/ui/Modal";
import MetricForm from "./MetricForm";
import SubmetricForm from "./SubmetricForm";
import SubmetricRow from "./SubmetricRow";
import type { MetricWithScore } from "@/types";

interface MetricAccordionProps {
  metric: MetricWithScore;
}

export default function MetricAccordion({ metric }: MetricAccordionProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [dialog, setDialog] = useState<"add" | "edit" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);
  const { submetrics } = metric;
  const contentId = `metric-${metric.id}`;

  return (
    <section className="rounded-2xl border border-card-border bg-card">
      <div className="flex items-center gap-2 py-3 pr-3 pl-5">
        <h2 className="min-w-0 flex-1">
          <button type="button" onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded} aria-controls={contentId}
            className="flex min-h-11 w-full cursor-pointer items-center gap-3 text-left">
            <span aria-hidden className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: metric.color }} />
            <span className="truncate text-base font-semibold text-foreground">{metric.name}</span>
            <ChevronDown size={16} aria-hidden
              className={`shrink-0 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
            <span className="ml-auto text-xl font-semibold tabular-nums text-foreground">
              {Math.round(metric.score * 100)}%
            </span>
          </button>
        </h2>
        <ActionsMenu label={`Actions for ${metric.name}`}
          onEdit={() => setDialog("edit")} onDelete={() => setDialog("delete")} />
      </div>

      <div id={contentId} hidden={!isExpanded} className="border-t border-card-border pt-2 pr-3 pb-4 pl-5">
        {submetrics.length > 0 ? (
          <ul className="divide-y divide-card-border">
            {submetrics.map((submetric) => (
              <SubmetricRow key={submetric.id} submetric={submetric} siblings={submetrics} />
            ))}
          </ul>
        ) : (
          <p className="py-3 text-sm text-muted-foreground">
            No items yet. Add one to start scoring this metric.
          </p>
        )}
        <div className="mt-2 flex items-center justify-between gap-3">
          <Button size="sm" variant="ghost" onPress={() => setDialog("add")} className="-ml-3">
            <Plus size={16} aria-hidden />
            Add item
          </Button>
          {submetrics.length > 0 && (
            <Link href={`/metrics/${metric.id}`}
              className="px-2 py-1 text-sm font-medium text-foreground hover:underline">
              View charts
            </Link>
          )}
        </div>
      </div>

      <Modal isOpen={dialog === "add"} onClose={closeDialog} title={`Add item to ${metric.name}`}>
        <SubmetricForm metricId={metric.id} onClose={closeDialog} onSubmit={closeDialog} />
      </Modal>
      <Modal isOpen={dialog === "edit"} onClose={closeDialog} title="Edit metric">
        <MetricForm metric={metric} onClose={closeDialog} onSubmit={closeDialog} />
      </Modal>
      <ConfirmDeleteDialog isOpen={dialog === "delete"} onClose={closeDialog}
        title={`Delete ${metric.name}?`}
        description="This also deletes all its items and every entry you've logged for them. You can't undo this."
        onDelete={() => deleteMetric(metric.id)} />
    </section>
  );
}
