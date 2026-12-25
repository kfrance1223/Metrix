"use client";

import { createContext, useContext, type ReactNode } from "react";

const CurrencyContext = createContext<string | null>(null);

interface CurrencyProviderProps {
  currency: string | null; // null when the profile couldn't be loaded
  children: ReactNode;
}

export default function CurrencyProvider({ currency, children }: CurrencyProviderProps) {
  return <CurrencyContext value={currency}>{children}</CurrencyContext>;
}

/** The profile currency, or null if unknown: amounts then show without a symbol. */
export function useCurrency(): string | null {
  return useContext(CurrencyContext);
}
