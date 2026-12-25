// Pure functions: money formatting. Amounts are never converted between currencies.

export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD", "JPY", "INR"];
export const DEFAULT_CURRENCY = "USD";

/** e.g. "$1,200", "€12.50". Without a currency, just the number. */
export function formatCurrency(value: number, currency: string | null): string {
  if (!currency) return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    trailingZeroDisplay: "stripIfInteger",
  }).format(value);
}

export function currencySymbol(currency: string | null): string {
  return formatCurrency(0, currency).replace("0", "");
}

/** Items follow the profile currency unless given another symbol. "$" was the old default. */
export function usesProfileCurrency(unitLabel: string | null): boolean {
  return !unitLabel || unitLabel === "$";
}
