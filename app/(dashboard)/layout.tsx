/**
 * app/(dashboard)/layout.tsx
 *
 * Shared layout for authenticated dashboard routes: persistent left
 * sidebar + scrolling main column. Ambient aurora + grain layers are
 * rendered inside DashboardClient so they only appear on the "/" route.
 */

import BottomNav from "@/components/layout/BottomNav";
import Sidebar from "@/components/layout/Sidebar";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen flex relative">
      <Sidebar email={user?.email ?? null} />
      <main className="flex-1 min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16 relative z-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
