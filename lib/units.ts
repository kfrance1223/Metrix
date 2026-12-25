// Pure functions: unit conversion.

/** Units a recommendation can be converted between, as the size of each in the family's base unit. */
const UNIT_FAMILIES: Record<string, number>[] = [
  // minutes
  { min: 1, mins: 1, minute: 1, minutes: 1, h: 60, hr: 60, hrs: 60, hour: 60, hours: 60 },
  // millilitres
  {
    ml: 1, l: 1000, liter: 1000, liters: 1000, litre: 1000, litres: 1000,
    glass: 250, glasses: 250, cup: 236.588, cups: 236.588,
    oz: 29.5735, "fl oz": 29.5735, "fl. oz": 29.5735,
  },
];

/** Converts between unit labels, e.g. hrs to mins. Unchanged if the labels aren't comparable. */
export function convertUnit(value: number, from: string, to: string | null): number {
  const source = from.trim().toLowerCase();
  const target = to?.trim().toLowerCase() ?? "";
  const family = UNIT_FAMILIES.find((units) => source in units && target in units);
  if (!family || family[source] === family[target]) return value;

  const converted = (value * family[source]) / family[target];
  return converted >= 10 ? Math.round(converted) : Math.round(converted * 10) / 10;
}
