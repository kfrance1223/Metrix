// Pure functions: unit conversion. Heights and weights are always stored in cm and kg.

import type { UnitSystem } from "@/types";

const CM_PER_INCH = 2.54;
const KG_PER_LB = 0.45359237;
const ML_PER_FL_OZ = 29.5735;

function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function cmToFeetInches(cm: number): { feet: number; inches: number } {
  const total = round(cm / CM_PER_INCH, 1);
  const feet = Math.floor(total / 12);
  return { feet, inches: round(total - feet * 12, 1) };
}

export function feetInchesToCm(feet: number, inches: number): number {
  return round((feet * 12 + inches) * CM_PER_INCH, 2);
}

export function kgToLb(kg: number): number {
  return round(kg / KG_PER_LB, 1);
}

export function lbToKg(lb: number): number {
  return round(lb * KG_PER_LB, 2);
}

/** e.g. "80 kg", "176.4 lb" */
export function formatWeight(kg: number, system: UnitSystem): string {
  return system === "imperial" ? `${kgToLb(kg)} lb` : `${kg} kg`;
}

/** An amount per kg of body weight, e.g. "1.6 g/kg", "0.73 g/lb" */
export function formatPerBodyWeight(range: number[], system: UnitSystem): string {
  const values = system === "imperial" ? range.map((g) => round(g * KG_PER_LB, 2)) : range;
  return `${values.join("–")} g/${system === "imperial" ? "lb" : "kg"}`;
}

/** e.g. "250 mL", "8.5 fl oz" */
export function formatVolume(ml: number, system: UnitSystem): string {
  return system === "imperial" ? `${round(ml / ML_PER_FL_OZ, 1)} fl oz` : `${ml} mL`;
}

/** Units a recommendation can be converted between, as the size of each in the family's base unit. */
const UNIT_FAMILIES: Record<string, number>[] = [
  // minutes
  { min: 1, mins: 1, minute: 1, minutes: 1, h: 60, hr: 60, hrs: 60, hour: 60, hours: 60 },
  // millilitres
  {
    ml: 1, l: 1000, liter: 1000, liters: 1000, litre: 1000, litres: 1000,
    glass: 250, glasses: 250, cup: 236.588, cups: 236.588,
    oz: ML_PER_FL_OZ, "fl oz": ML_PER_FL_OZ, "fl. oz": ML_PER_FL_OZ,
  },
];

/** Converts between unit labels, e.g. hrs to mins. Unchanged if the labels aren't comparable. */
export function convertUnit(value: number, from: string, to: string | null): number {
  const source = from.trim().toLowerCase();
  const target = to?.trim().toLowerCase() ?? "";
  const family = UNIT_FAMILIES.find((units) => source in units && target in units);
  if (!family || family[source] === family[target]) return value;

  const converted = (value * family[source]) / family[target];
  return round(converted, converted >= 10 ? 0 : 1);
}
