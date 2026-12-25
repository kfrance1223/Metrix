// The greeting and date take the time zone as a prop: React keeps the server's text where
// hydration warnings are suppressed. Only the locale and the minute can still differ.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import MetricForm from "@/components/metrics/MetricForm";
import { getHour } from "@/lib/periods";

interface DashboardHeaderProps {
  name: string | null;
  timeZone: string;
}

function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardHeader({ name, timeZone }: DashboardHeaderProps) {
  const router = useRouter();
  const [isFormOpen, setIsFormOpen] = useState(false);

  const now = new Date();
  const greeting = greetingFor(getHour(now, timeZone));
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone,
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

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} title="New metric">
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
