"use client";

import { useState } from "react";
import { Button, Modal } from "@heroui/react";
import { Plus } from "lucide-react";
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

      <Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen}>
        <Modal.Container size="sm">
          <Modal.Dialog>
            {/* HeroUI reads --muted as a text color; this theme uses it as a background. */}
            <Modal.CloseTrigger className="text-muted-foreground!" />
            <Modal.Header>
              <Modal.Heading>Log entry</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <EntryForm
                submetrics={submetrics}
                defaultSubmetricId={submetric?.id}
                onLogged={() => setIsOpen(false)}
              />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </>
  );
}
