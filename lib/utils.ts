import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format an ISO date string into a short human-readable label.
 * e.g. "2026-03-14T10:00:00Z" → "Mar 14"
 * Pass timeZone when rendering on the server; the browser already uses the user's.
 */
export function formatDate(iso: string, timeZone?: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone });
}
