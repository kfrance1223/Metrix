// Shows fitness or finance fields only if the user has matching metrics; shows both if neither.

"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { upsertUserProfile, generateAndStoreRecommendations } from "@/lib/actions";
import { HeightInput, WeightInput } from "@/components/profile/MeasurementInputs";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { CURRENCIES, currencySymbol, DEFAULT_CURRENCY } from "@/lib/currency";
import type { UserProfile, ActivityLevel, FitnessGoal, EmploymentType, Sex, UnitSystem } from "@/types";

const SEX_OPTIONS: { value: Sex | ""; label: string }[] = [
  { value: "", label: "Not set" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel | ""; label: string }[] = [
  { value: "", label: "Not set" },
  { value: "sedentary", label: "Little or no exercise" },
  { value: "lightly_active", label: "Light (1-3 days a week)" },
  { value: "moderately_active", label: "Moderate (3-5 days a week)" },
  { value: "very_active", label: "High (6-7 days a week)" },
  { value: "extra_active", label: "Athlete or physical job" },
];

const GOAL_OPTIONS: { value: FitnessGoal | ""; label: string }[] = [
  { value: "", label: "Not set" },
  { value: "lose_fat", label: "Lose fat" },
  { value: "maintain", label: "Maintain" },
  { value: "build_muscle", label: "Build muscle" },
];

const EMPLOYMENT_OPTIONS: { value: EmploymentType | ""; label: string }[] = [
  { value: "", label: "Not set" },
  { value: "full_time", label: "Full time" },
  { value: "part_time", label: "Part time" },
  { value: "freelance", label: "Freelance" },
  { value: "self_employed", label: "Self-employed" },
  { value: "unemployed", label: "Unemployed" },
];

const UNIT_OPTIONS: { value: UnitSystem; label: string }[] = [
  { value: "metric", label: "Metric (kg, cm)" },
  { value: "imperial", label: "Imperial (lb, ft)" },
];

const CURRENCY_OPTIONS = CURRENCIES.map((code) => ({
  value: code,
  label: `${code} (${currencySymbol(code)})`,
}));

interface ProfileFormClientProps {
  initialProfile: UserProfile | null;
  hasFitnessMetrics: boolean;
  hasFinanceMetrics: boolean;
  /** If true, renders in compact mode for onboarding embed. */
  compact?: boolean;
  onComplete?: () => void;
}

export default function ProfileFormClient({
  initialProfile,
  hasFitnessMetrics,
  hasFinanceMetrics,
  compact = false,
  onComplete,
}: ProfileFormClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [firstName, setFirstName] = useState(initialProfile?.first_name ?? "");
  const [lastName, setLastName] = useState(initialProfile?.last_name ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(initialProfile?.date_of_birth ?? "");
  const [sex, setSex] = useState<Sex | "">(initialProfile?.sex ?? "");
  const [heightCm, setHeightCm] = useState(initialProfile?.height_cm?.toString() ?? "");
  const [weightKg, setWeightKg] = useState(initialProfile?.weight_kg?.toString() ?? "");
  const [bodyFat, setBodyFat] = useState(initialProfile?.body_fat_percentage?.toString() ?? "");
  const [activityLevel, setActivityLevel] = useState<ActivityLevel | "">(initialProfile?.activity_level ?? "");
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal | "">(initialProfile?.fitness_goal ?? "");
  const [hideCalorieRecs, setHideCalorieRecs] = useState(initialProfile?.hide_calorie_recs ?? false);

  const [monthlyIncome, setMonthlyIncome] = useState(initialProfile?.monthly_income?.toString() ?? "");
  const [monthlyExpenses, setMonthlyExpenses] = useState(initialProfile?.monthly_expenses?.toString() ?? "");
  const [totalDebt, setTotalDebt] = useState(initialProfile?.total_debt?.toString() ?? "");
  const [hasEmployerMatch, setHasEmployerMatch] = useState(initialProfile?.has_employer_match ?? false);
  const [employerMatchPercent, setEmployerMatchPercent] = useState(initialProfile?.employer_match_percent?.toString() ?? "");
  const [employmentType, setEmploymentType] = useState<EmploymentType | "">(initialProfile?.employment_type ?? "");

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(initialProfile?.unit_system ?? "metric");
  const [currency, setCurrency] = useState(initialProfile?.currency ?? DEFAULT_CURRENCY);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Feet and inches are each valid on their own but can still add up to too little or too much.
    const height = parseFloat(heightCm);
    if (height < 100 || height > 250) {
      setError("Enter a height between 3 ft 4 in and 8 ft 2 in.");
      return;
    }

    startTransition(async () => {
      try {
        await upsertUserProfile({
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          date_of_birth: dateOfBirth || null,
          sex: sex || null,
          height_cm: heightCm ? parseFloat(heightCm) : null,
          weight_kg: weightKg ? parseFloat(weightKg) : null,
          body_fat_percentage: bodyFat ? parseFloat(bodyFat) : null,
          activity_level: activityLevel || null,
          fitness_goal: fitnessGoal || null,
          hide_calorie_recs: hideCalorieRecs,
          monthly_income: monthlyIncome ? parseFloat(monthlyIncome) : null,
          monthly_expenses: monthlyExpenses ? parseFloat(monthlyExpenses) : null,
          total_debt: totalDebt ? parseFloat(totalDebt) : null,
          has_employer_match: hasEmployerMatch,
          employer_match_percent: employerMatchPercent ? parseFloat(employerMatchPercent) : null,
          employment_type: employmentType || null,
          unit_system: unitSystem,
          currency,
        });

        await generateAndStoreRecommendations();

        if (onComplete) {
          onComplete();
        } else {
          setSuccess(true);
          router.refresh();
        }
      } catch (err) {
        console.error(err);
        setError("Couldn't save your profile. Try again.");
      }
    });
  };

  const symbol = currencySymbol(currency);
  const showFitness = hasFitnessMetrics || (!hasFitnessMetrics && !hasFinanceMetrics);
  const showFinance = hasFinanceMetrics || (!hasFitnessMetrics && !hasFinanceMetrics);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Section title="About you">
        <Input label="First name" maxLength={50} autoComplete="given-name"
          value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <Input label="Last name" maxLength={50} autoComplete="family-name"
          value={lastName} onChange={(e) => setLastName(e.target.value)} />
      </Section>

      <Section title="Units and currency">
        <Select label="Units" value={unitSystem} options={UNIT_OPTIONS} onChange={setUnitSystem} />
        <Select label="Currency" value={currency} options={CURRENCY_OPTIONS} onChange={setCurrency} />
        {!compact && (
          <p className="text-xs text-muted-foreground sm:col-span-2">
            Units apply to your height, weight and recommendations. Changing currency changes the
            symbol only; amounts aren&apos;t converted.
          </p>
        )}
      </Section>

      {showFitness && (
        <Section title="Fitness">
          <Input label="Date of birth" type="date" autoComplete="bday"
            value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
          <Select label="Sex" value={sex} options={SEX_OPTIONS} onChange={setSex} />
          <HeightInput unitSystem={unitSystem} value={heightCm} onChange={setHeightCm} />
          <WeightInput unitSystem={unitSystem} value={weightKg} onChange={setWeightKg} />
          <Input label="Body fat (%)" type="number" min="1" max="60" step="any"
            value={bodyFat} onChange={(e) => setBodyFat(e.target.value)} />
          <Select label="Activity level" value={activityLevel} options={ACTIVITY_OPTIONS}
            onChange={setActivityLevel} />
          <Select label="Goal" value={fitnessGoal} options={GOAL_OPTIONS} onChange={setFitnessGoal} />
          <Checkbox label="Hide calorie recommendations" checked={hideCalorieRecs}
            onChange={setHideCalorieRecs} />
        </Section>
      )}

      {showFinance && (
        <Section title="Finance">
          <Input label={`Monthly income (${symbol})`} type="number" min="0" step="any"
            value={monthlyIncome} onChange={(e) => setMonthlyIncome(e.target.value)} />
          <Input label={`Monthly expenses (${symbol})`} type="number" min="0" step="any"
            value={monthlyExpenses} onChange={(e) => setMonthlyExpenses(e.target.value)} />
          <Input label={`Total debt (${symbol})`} type="number" min="0" step="any"
            value={totalDebt} onChange={(e) => setTotalDebt(e.target.value)} />
          <Select label="Employment" value={employmentType} options={EMPLOYMENT_OPTIONS}
            onChange={setEmploymentType} />
          <Checkbox label="My employer matches retirement contributions"
            checked={hasEmployerMatch} onChange={setHasEmployerMatch} />
          {hasEmployerMatch && (
            <Input label="Employer match (%)" type="number" min="0" max="100" step="any"
              value={employerMatchPercent} onChange={(e) => setEmployerMatchPercent(e.target.value)} />
          )}
        </Section>
      )}

      <p className="text-xs text-muted-foreground">
        Recommendations are general wellness guidelines, not medical or financial advice.
      </p>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {success && (
        <p role="status" className="text-sm text-foreground">
          Profile saved. Your recommendations are up to date.
        </p>
      )}

      <div className="flex justify-end gap-2">
        {compact && onComplete && (
          <Button variant="ghost" type="button" onClick={onComplete} disabled={isPending}>Skip</Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : compact ? "Save and continue" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-card-border bg-card p-5">
      <h2 className="mb-4 text-base font-semibold text-foreground">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

interface CheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Checkbox({ label, checked, onChange }: CheckboxProps) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm text-foreground sm:col-span-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 accent-accent" />
      {label}
    </label>
  );
}
