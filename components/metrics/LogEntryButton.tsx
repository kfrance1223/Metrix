"use client";

import { useState } from "react";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import EntryForm from "./EntryForm";
import type { Submetric } from "@/types";

interface LogEntryButtonProps {
  submetrics: Submetric[];
  /** Preselects this item and renders the compact per-item button. */
  submetric?: Submetric;
}

export default function LogEntryButton({ submetrics, submetric }: LogEntryButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant={submetric ? "outline" : "primary"}
        size={submetric ? "sm" : "md"}
        onPress={() => setIsOpen(true)}
        aria-label={submetric ? `Log ${submetric.name}` : undefined}
      >
        <Plus size={16} aria-hidden />
        {submetric ? "Log" : "Log entry"}
      </Button>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Log entry">
        <EntryForm
          submetrics={submetrics}
          defaultSubmetricId={submetric?.id}
          onLogged={() => setIsOpen(false)}
        />
      </Modal>
    </>
  );
}
