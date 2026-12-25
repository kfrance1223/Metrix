import BottomNav from "@/components/layout/BottomNav";
import Sidebar from "@/components/layout/Sidebar";
import TimeZoneSync from "@/components/providers/TimeZoneSync";
import { getTimeZone } from "@/lib/server-time-zone";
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
  const timeZone = await getTimeZone();

  return (
    <div className="min-h-screen flex relative">
      <TimeZoneSync serverTimeZone={timeZone} />
      <Sidebar email={user?.email ?? null} />
      <main className="flex-1 min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16 relative z-10">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
      <BottomNav />
    </div>
  );
}
