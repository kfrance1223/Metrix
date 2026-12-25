import BottomNav from "@/components/layout/BottomNav";
import Sidebar from "@/components/layout/Sidebar";
import CurrencyProvider from "@/components/providers/CurrencyProvider";
import TimeZoneSync from "@/components/providers/TimeZoneSync";
import { DEFAULT_CURRENCY } from "@/lib/currency";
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

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("currency")
    .maybeSingle();
  // Don't throw: pages report outages themselves, and Settings must stay reachable.
  if (profileError) console.error("Failed to fetch currency:", profileError.message);
  const currency = profileError ? null : profile?.currency ?? DEFAULT_CURRENCY;

  return (
    <div className="min-h-screen flex relative">
      <TimeZoneSync serverTimeZone={timeZone} />
      <Sidebar email={user?.email ?? null} />
      <main className="flex-1 min-w-0 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16 relative z-10">
        <div className="max-w-6xl mx-auto">
          <CurrencyProvider currency={currency}>{children}</CurrencyProvider>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
