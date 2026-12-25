// Run with `bun test`.

import assert from "node:assert/strict";
import { test } from "node:test";
import { generateAllRecommendations } from "./recommendations";
import type { Metric, Submetric, UserProfile } from "@/types";

function profile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    id: "p", user_id: "u", first_name: null, last_name: null,
    date_of_birth: null, sex: null, height_cm: null, weight_kg: null, body_fat_percentage: null,
    activity_level: null, fitness_goal: null, special_conditions: [], hide_calorie_recs: false,
    monthly_income: null, monthly_expenses: null, total_debt: null,
    has_employer_match: false, employer_match_percent: null, employment_type: null,
    unit_system: "metric", currency: "USD", created_at: "", updated_at: "",
    ...overrides,
  };
}

function metricWith(name: string, item: Partial<Submetric>): Metric & { submetrics: Submetric[] } {
  return {
    id: "m", user_id: "u", name, color: "#000000", weight: 100, sort_order: 0,
    created_at: "", updated_at: "",
    submetrics: [{
      id: "s", metric_id: "m", name: "Item", unit_type: "number", unit_label: null, target_value: 1,
      tracking_period: "daily", aggregation_type: "sum", weight: 100, sort_order: 0,
      created_at: "", updated_at: "", ...item,
    }],
  };
}

function targetFor(person: Partial<UserProfile>, metric: string, item: Partial<Submetric>) {
  return generateAllRecommendations(profile(person), [metricWith(metric, item)])[0]?.recommended_target;
}

test("recommended targets are converted to the item's own unit", () => {
  const person: Partial<UserProfile> = { weight_kg: 80, activity_level: "sedentary" };
  assert.equal(targetFor(person, "Fitness", { name: "Water", unit_label: "glasses" }), 11);
  assert.equal(targetFor(person, "Fitness", { name: "Water", unit_label: "mL" }), 2750);
  assert.equal(targetFor(person, "Fitness", { name: "Water", unit_label: "fl oz" }), 93);
  assert.equal(targetFor(person, "Fitness", { name: "Water", unit_label: "bottles" }), 11);

  const goal: Partial<UserProfile> = { fitness_goal: "maintain" };
  const hours = targetFor(goal, "Fitness", { name: "Exercise", unit_type: "time", unit_label: "hrs" });
  const minutes = targetFor(goal, "Fitness", { name: "Exercise", unit_type: "time", unit_label: "mins" });
  assert.equal(hours, 0.36); // 150 minutes a week
  assert.equal(minutes, 22);
});

test("items that can't hold a formula's kind of target get no recommendation", () => {
  const income: Partial<UserProfile> = { monthly_income: 4000 };
  assert.equal(targetFor(income, "Finance", { name: "Savings", unit_type: "currency" }), undefined);
  assert.equal(targetFor(income, "Finance", { name: "Savings rate", unit_type: "percentage" }), 20);
  assert.equal(targetFor({ fitness_goal: "maintain" }, "Fitness", { name: "Workout", unit_type: "boolean" }), undefined);
});
