"use client";

import { useState } from "react";
import { AlertDialog, Button } from "@heroui/react";

interface ConfirmDeleteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: string;
  onDelete: () => Promise<void>;
}

export default function ConfirmDeleteDialog({
  isOpen, onClose, title, description, onDelete,
}: ConfirmDeleteDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleClose = () => {
    setFailed(false);
    onClose();
  };

  const handleDelete = async () => {
    setFailed(false);
    setDeleting(true);
    try {
      await onDelete();
      handleClose();
    } catch (err) {
      console.error("Failed to delete:", err);
      setFailed(true);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <AlertDialog.Container size="sm">
        <AlertDialog.Dialog>
          <AlertDialog.Header>
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body>
            <p className="text-sm text-muted-foreground">{description}</p>
            {failed && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                Couldn&apos;t delete. Try again.
              </p>
            )}
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button variant="outline" onPress={handleClose} isDisabled={deleting}>Cancel</Button>
            <Button variant="danger" onPress={handleDelete} isDisabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
