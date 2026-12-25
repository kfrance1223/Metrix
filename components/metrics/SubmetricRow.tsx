"use client";

import { useState } from "react";
import { deleteSubmetric } from "@/lib/actions";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatProgress } from "@/lib/history";
import ActionsMenu from "@/components/ui/ActionsMenu";
import ConfirmDeleteDialog from "@/components/ui/ConfirmDeleteDialog";
import Modal from "@/components/ui/Modal";
import LogEntryButton from "./LogEntryButton";
import MarkDoneButton from "./MarkDoneButton";
import SubmetricForm from "./SubmetricForm";
import type { SubmetricWithScore } from "@/types";

interface SubmetricRowProps {
  submetric: SubmetricWithScore;
  siblings: SubmetricWithScore[]; // choices in the log dialog
}

export default function SubmetricRow({ submetric, siblings }: SubmetricRowProps) {
  const currency = useCurrency();
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const closeDialog = () => setDialog(null);
  const isUndoneHabit = submetric.unit_type === "boolean" && submetric.score < 1;

  return (
    <li className="flex min-h-14 items-center gap-2 py-2">
      <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
        <p className="truncate text-sm font-medium text-foreground">{submetric.name}</p>
        <p className="text-sm text-muted-foreground">{formatProgress(submetric, currency)}</p>
      </div>
      <span className="hidden text-sm tabular-nums text-muted-foreground sm:block">
        {Math.round(submetric.score * 100)}%
      </span>
      {isUndoneHabit ? (
        <MarkDoneButton submetric={submetric} />
      ) : (
        <LogEntryButton submetrics={siblings} submetric={submetric} />
      )}
      <ActionsMenu label={`Actions for ${submetric.name}`}
        onEdit={() => setDialog("edit")} onDelete={() => setDialog("delete")} />

      <Modal isOpen={dialog === "edit"} onClose={closeDialog} title="Edit item">
        <SubmetricForm metricId={submetric.metric_id} submetric={submetric}
          onClose={closeDialog} onSubmit={closeDialog} />
      </Modal>
      <ConfirmDeleteDialog isOpen={dialog === "delete"} onClose={closeDialog}
        title={`Delete ${submetric.name}?`}
        description="This also deletes every entry you've logged for it. You can't undo this."
        onDelete={() => deleteSubmetric(submetric.id)} />
    </li>
  );
}
