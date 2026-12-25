"use client";

import type { ReactNode } from "react";
import { Modal as HeroModal } from "@heroui/react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export default function Modal({ isOpen, onClose, title, children }: ModalProps) {
  return (
    <HeroModal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <HeroModal.Container size="sm">
        <HeroModal.Dialog>
          {/* HeroUI reads --muted as a text color; this theme uses it as a background. */}
          <HeroModal.CloseTrigger className="text-muted-foreground!" />
          <HeroModal.Header>
            <HeroModal.Heading>{title}</HeroModal.Heading>
          </HeroModal.Header>
          <HeroModal.Body>{children}</HeroModal.Body>
        </HeroModal.Dialog>
      </HeroModal.Container>
    </HeroModal.Backdrop>
  );
}
