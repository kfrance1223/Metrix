"use client";

import { useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Button, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const subscribe = () => () => {};

/** False while server-rendering and hydrating, when the saved theme isn't known yet. */
function useIsClient() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const isClient = useIsClient();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold text-foreground">Settings</h1>

      <div className="divide-y divide-card-border rounded-2xl border border-card-border bg-card px-5">
        <section className="flex min-h-18 items-center justify-between gap-4 py-4">
          <h2 className="text-sm font-medium text-foreground">Theme</h2>
          <ToggleButtonGroup
            size="sm"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={isClient && theme ? [theme] : []}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0];
              if (next !== undefined) setTheme(String(next));
            }}
            aria-label="Theme"
          >
            <ToggleButton id="light">Light</ToggleButton>
            <ToggleButton id="dark">
              <ToggleButtonGroup.Separator />
              Dark
            </ToggleButton>
          </ToggleButtonGroup>
        </section>

        <section className="flex min-h-18 items-center justify-between gap-4 py-4">
          <h2 className="text-sm font-medium text-foreground">Account</h2>
          <Button size="sm" variant="outline" onPress={handleLogout}>
            <LogOut size={16} aria-hidden />
            Log out
          </Button>
        </section>
      </div>
    </div>
  );
}
