"use client";

import { useRouter } from "next/navigation";
import ProfileFormClient from "@/components/profile/ProfileFormClient";
import type { UserProfile } from "@/types";

interface OnboardingProfileProps {
  initialProfile: UserProfile | null;
  hasFitnessMetrics: boolean;
  hasFinanceMetrics: boolean;
}

export default function OnboardingProfile(props: OnboardingProfileProps) {
  const router = useRouter();
  return (
    <ProfileFormClient {...props} compact onComplete={() => router.push("/")} />
  );
}
