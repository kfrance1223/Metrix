// A separate route because creating metrics marks onboarding complete, and /onboarding
// then redirects to the dashboard.

import { redirect } from "next/navigation";
import OnboardingHeader from "@/components/onboarding/OnboardingHeader";
import OnboardingProfile from "@/components/onboarding/OnboardingProfile";
import { FITNESS_CATEGORY_ALIASES, FINANCE_CATEGORY_ALIASES } from "@/lib/recommendations/constants";
import { createClient } from "@/lib/supabase/server";

export default async function OnboardingProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Prefill rather than redirect: saving re-renders this page, so a redirect here would
  // override the form's own navigation to the dashboard.
  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Failed to fetch profile: ${profileError.message}`);

  const { data: metrics, error: metricsError } = await supabase.from("metrics").select("name");
  if (metricsError) throw new Error(`Failed to fetch metrics: ${metricsError.message}`);

  const matches = (aliases: readonly string[]) =>
    metrics.some((m) => aliases.some((alias) => m.name.toLowerCase().includes(alias)));

  return (
    <div className="mx-auto max-w-2xl">
      <OnboardingHeader
        step="Step 2 of 2"
        title="Get targets that fit you"
        description="Share what you like and we'll suggest targets. Every field is optional."
      />
      <OnboardingProfile
        initialProfile={profile}
        hasFitnessMetrics={matches(FITNESS_CATEGORY_ALIASES)}
        hasFinanceMetrics={matches(FINANCE_CATEGORY_ALIASES)}
      />
    </div>
  );
}
