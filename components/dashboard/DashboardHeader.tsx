// Greeting and date use the viewer's time zone and can differ from the server render,
// so hydration warnings are suppressed on them.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import MetricForm from "@/components/metrics/MetricForm";

interface DashboardHeaderProps {
  name: string | null;
}

function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardHeader({ name }: DashboardHeaderProps) {
  const router = useRouter();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const now = new Date();
  const greeting = greetingFor(now.getHours());
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1
          className="text-2xl font-semibold text-foreground"
          suppressHydrationWarning
        >
          {greeting}
          {name ? `, ${name}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground mt-1" suppressHydrationWarning>
          {dateLabel}
        </p>
      </div>

      <Button variant="outline" onPress={() => setIsFormOpen(true)}>
        <Plus size={16} aria-hidden />
        New metric
      </Button>

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}>
        <MetricForm
          onClose={() => setIsFormOpen(false)}
          onSubmit={() => {
            setIsFormOpen(false);
            router.refresh();
          }}
        />
      </Modal>
    </header>
  );
}
