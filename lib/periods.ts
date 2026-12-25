// Pure functions: calendar periods in the user's time zone, not the server's.

import type { TrackingPeriod } from "@/types";

export interface PeriodWindow {
  start: Date;
  end: Date;
}

export const TIME_ZONE_COOKIE = "tz";
export const DEFAULT_TIME_ZONE = "UTC";

const DAY_MS = 24 * 60 * 60 * 1000;
const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      calendar: "gregory",
      numberingSystem: "latn",
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** The value if it is a time zone this runtime knows, otherwise UTC. */
export function parseTimeZone(value: string | undefined): string {
  if (!value) return DEFAULT_TIME_ZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

/** The wall-clock time in `timeZone`, encoded as if it were UTC. */
function toWallClock(date: Date, timeZone: string): Date {
  const parts: Record<string, number> = {};
  for (const { type, value } of getFormatter(timeZone).formatToParts(date)) {
    parts[type] = Number(value);
  }
  return new Date(
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  );
}

/** The hour of day (0–23) in `timeZone`. */
export function getHour(date: Date, timeZone: string): number {
  return toWallClock(date, timeZone).getUTCHours();
}

/**
 * The first instant of a calendar day in `timeZone`. Out-of-range days roll over, as in
 * Date.UTC. The offsets on both sides of the day are tried because clocks may change on it,
 * in some zones at midnight itself.
 */
function startOfDay(year: number, month: number, day: number, timeZone: string): Date {
  const midnight = Date.UTC(year, month, day);
  const candidates = [midnight - DAY_MS, midnight + DAY_MS]
    .map((t) => midnight - (toWallClock(new Date(t), timeZone).getTime() - t))
    .sort((a, b) => a - b);
  const match = candidates.find((t) => {
    const wall = toWallClock(new Date(t), timeZone).getTime();
    return wall >= midnight && wall < midnight + DAY_MS;
  });
  return new Date(match ?? candidates[1]);
}

/** The tracking period containing `date`. Weeks start on Sunday. */
export function getPeriodForDate(
  period: TrackingPeriod,
  date: Date,
  timeZone: string
): PeriodWindow {
  const wall = toWallClock(date, timeZone);
  const year = wall.getUTCFullYear();
  const month = wall.getUTCMonth();
  const day = wall.getUTCDate();

  if (period === "daily") {
    return {
      start: startOfDay(year, month, day, timeZone),
      end: startOfDay(year, month, day + 1, timeZone),
    };
  }

  if (period === "weekly") {
    const sunday = day - wall.getUTCDay();
    return {
      start: startOfDay(year, month, sunday, timeZone),
      end: startOfDay(year, month, sunday + 7, timeZone),
    };
  }

  return {
    start: startOfDay(year, month, 1, timeZone),
    end: startOfDay(year, month + 1, 1, timeZone),
  };
}

/**
 * How far back score pages fetch entries: 30 days, or the start of the month if that is
 * earlier, so monthly scores keep the 1st on the 31st.
 */
export function getEntryWindowStart(timeZone: string, now = new Date()): Date {
  const thirtyDaysAgo = now.getTime() - 30 * DAY_MS;
  const monthStart = getPeriodForDate("monthly", now, timeZone).start.getTime();
  return new Date(Math.min(thirtyDaysAgo, monthStart));
}
