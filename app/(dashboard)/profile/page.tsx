import { createClient } from "@/lib/supabase/server";
import ProfileFormClient from "@/components/profile/ProfileFormClient";
import { FITNESS_CATEGORY_ALIASES, FINANCE_CATEGORY_ALIASES } from "@/lib/recommendations/constants";

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user!.id)
    .single();

  // No row yet is normal. Otherwise stop, so a blank form can't overwrite a saved profile.
  if (profileError && profileError.code !== "PGRST116") {
    throw new Error(`Failed to fetch profile: ${profileError.message}`);
  }

  const { data: metrics } = await supabase
    .from("metrics")
    .select("name");

  const metricNames = (metrics ?? []).map((m) => m.name.toLowerCase());
  const hasFitnessMetrics = metricNames.some((name: string) =>
    FITNESS_CATEGORY_ALIASES.some((alias) => name.includes(alias))
  );
  const hasFinanceMetrics = metricNames.some((name: string) =>
    FINANCE_CATEGORY_ALIASES.some((alias) => name.includes(alias))
  );

  const profileAge = profile?.updated_at ? daysSince(profile.updated_at) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-foreground">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          We use this to suggest targets. Every field is optional.
        </p>
      </header>

      {profileAge !== null && profileAge > 180 && (
        <div className="mb-4 rounded-2xl border border-accent/40 bg-accent/10 px-5 py-3 text-sm text-foreground">
          You last updated your profile {profileAge} days ago. Check that your weight and income are still right.
        </div>
      )}
      <ProfileFormClient
        initialProfile={profile ?? null}
        hasFitnessMetrics={hasFitnessMetrics}
        hasFinanceMetrics={hasFinanceMetrics}
      />
    </div>
  );
}
