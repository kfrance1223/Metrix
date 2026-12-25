"use client";

import { Dropdown } from "@heroui/react";
import { MoreHorizontal } from "lucide-react";

interface ActionsMenuProps {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ActionsMenu({ label, onEdit, onDelete }: ActionsMenuProps) {
  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={label}
        className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
      >
        <MoreHorizontal size={18} aria-hidden />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu aria-label={label}>
          <Dropdown.Item id="edit" onAction={onEdit}>Edit</Dropdown.Item>
          <Dropdown.Item id="delete" variant="danger" onAction={onDelete}>Delete</Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
