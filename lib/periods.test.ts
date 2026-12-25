// Run with `bun test`. Results must not depend on the machine's own time zone.

import assert from "node:assert/strict";
import { test } from "node:test";
import { computeDailyValues, computeScoreHistory } from "./history";
import { computeDailyStreak, computeSubmetricStreak, computeTrend } from "./insights";
import { getEntryWindowStart, getHour, getPeriodForDate, parseTimeZone } from "./periods";
import { computeOverallScore, filterCurrentPeriod, normalizeValue } from "./scoring";
import type { MetricWithScore, SubmetricEntry, SubmetricWithScore, TrackingPeriod } from "@/types";

const LA = "America/Los_Angeles";

function bounds(period: TrackingPeriod, at: string, timeZone: string): [string, string] {
  const { start, end } = getPeriodForDate(period, new Date(at), timeZone);
  return [start.toISOString(), end.toISOString()];
}

function entry(recordedAt: string, value = 1): SubmetricEntry {
  return {
    id: recordedAt,
    submetric_id: "s",
    user_id: "u",
    value,
    recorded_at: recordedAt,
    note: null,
    created_at: recordedAt,
  };
}

function dailyItem(entries: SubmetricEntry[]): SubmetricWithScore {
  return {
    id: "s",
    metric_id: "m",
    name: "Walks",
    unit_type: "number",
    unit_label: null,
    target_value: 1,
    tracking_period: "daily",
    aggregation_type: "sum",
    weight: 100,
    sort_order: 0,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    currentPeriodValue: 0,
    score: 0,
    entries,
  };
}

test("a noon entry still counts at 6pm in Los Angeles, after midnight UTC", () => {
  const now = new Date("2026-12-26T02:00:00Z");
  const entries = [entry("2026-12-25T20:00:00+00:00"), entry("2026-12-25T07:59:59+00:00")];
  assert.deepEqual(
    filterCurrentPeriod(entries, "daily", LA, now).map((e) => e.id),
    ["2026-12-25T20:00:00+00:00"]
  );
});

test("an entry at exactly midnight belongs to the new day", () => {
  const now = new Date("2026-12-25T20:00:00Z");
  assert.equal(filterCurrentPeriod([entry("2026-12-25T08:00:00+00:00")], "daily", LA, now).length, 1);
});

test("weeks start on Sunday and months on the 1st, in the user's zone", () => {
  const now = "2027-01-01T02:00:00Z"; // Thursday Dec 31 in Los Angeles, Friday Jan 1 in Tokyo
  assert.deepEqual(bounds("weekly", now, LA), ["2026-12-27T08:00:00.000Z", "2027-01-03T08:00:00.000Z"]);
  assert.deepEqual(bounds("monthly", now, LA), ["2026-12-01T08:00:00.000Z", "2027-01-01T08:00:00.000Z"]);
  assert.deepEqual(bounds("monthly", now, "Asia/Tokyo"), ["2026-12-31T15:00:00.000Z", "2027-01-31T15:00:00.000Z"]);
});

test("days with a clock change last 23 or 25 hours", () => {
  assert.deepEqual(bounds("daily", "2026-03-08T20:00:00Z", LA), ["2026-03-08T08:00:00.000Z", "2026-03-09T07:00:00.000Z"]);
  assert.deepEqual(bounds("daily", "2026-11-01T20:00:00Z", LA), ["2026-11-01T07:00:00.000Z", "2026-11-02T08:00:00.000Z"]);
});

test("consecutive days meet with no gap or overlap all year", () => {
  // Santiago and Havana change clocks at midnight; Lord Howe shifts by 30 minutes.
  for (const zone of [LA, "America/Santiago", "America/Havana", "Australia/Lord_Howe", "Asia/Kathmandu", "UTC"]) {
    let day = getPeriodForDate("daily", new Date("2026-01-01T12:00:00Z"), zone);
    for (let i = 0; i < 366; i++) {
      const next = getPeriodForDate("daily", day.end, zone);
      assert.equal(next.start.getTime(), day.end.getTime(), `${zone} ${day.end.toISOString()}`);
      const hours = (next.end.getTime() - next.start.getTime()) / 3_600_000;
      assert.ok(hours >= 23 && hours <= 25, `${zone} ${next.start.toISOString()} lasts ${hours}h`);
      day = next;
    }
  }
});

test("streaks follow the user's days", () => {
  // 9pm in Los Angeles on Dec 23, 24 and 25, which is the next day in UTC.
  const item = dailyItem(["2026-12-24", "2026-12-25", "2026-12-26"].map((d) => entry(`${d}T05:00:00Z`)));
  const now = new Date("2026-12-26T06:00:00Z");
  assert.equal(computeSubmetricStreak(item, item.entries, LA, now).currentStreak, 3);
  const metric = { submetrics: [item] } as unknown as MetricWithScore;
  assert.equal(computeDailyStreak([metric], LA, now), 3);
  // By 1am the new day has no entry yet, so the count runs from yesterday.
  assert.equal(computeDailyStreak([metric], LA, new Date("2026-12-26T09:00:00Z")), 3);
});

test("chart history puts evening entries on the user's day", () => {
  const item = dailyItem([entry("2026-12-25T05:00:00Z", 4), entry("2026-12-26T05:00:00Z", 7)]);
  const now = new Date("2026-12-26T06:00:00Z"); // 10pm on Dec 25 in Los Angeles
  assert.deepEqual(computeDailyValues(item, LA, 3, now), [
    { label: "Dec 23", value: null },
    { label: "Dec 24", value: 4 },
    { label: "Dec 25", value: 7 },
  ]);
  assert.deepEqual(computeScoreHistory([item], LA, 2, now).map((p) => p.value), [100, 100]);
});

test("90 days of history have distinct labels across a clock change", () => {
  const points = computeDailyValues(dailyItem([]), LA, 90, new Date("2026-12-26T06:00:00Z"));
  assert.equal(new Set(points.map((p) => p.label)).size, 90);
  assert.equal(points[0].label, "Sep 27");
});

test("trends compare the user's today with their yesterday", () => {
  const item = { ...dailyItem([entry("2026-12-25T05:00:00Z", 1), entry("2026-12-26T05:00:00Z", 2)]), target_value: 4 };
  assert.equal(computeTrend(item, LA, new Date("2026-12-26T06:00:00Z")), 25);
});

test("the greeting hour is the user's", () => {
  assert.equal(getHour(new Date("2026-12-26T02:00:00Z"), LA), 18);
});

test("on the 31st the fetch window still reaches the 1st", () => {
  assert.equal(getEntryWindowStart("UTC", new Date("2026-12-31T18:00:00Z")).toISOString(), "2026-12-01T00:00:00.000Z");
  assert.equal(getEntryWindowStart("UTC", new Date("2026-12-10T18:00:00Z")).toISOString(), "2026-11-10T18:00:00.000Z");
});

test("a missing or invalid time zone falls back to UTC", () => {
  assert.equal(parseTimeZone(undefined), "UTC");
  assert.equal(parseTimeZone("Not/AZone"), "UTC");
  assert.equal(parseTimeZone(LA), LA);
});

test("percentages are scored against their target", () => {
  assert.equal(normalizeValue(20, 20, "percentage"), 1);
  assert.equal(normalizeValue(10, 20, "percentage"), 0.5);
  assert.equal(normalizeValue(90, 100, "percentage"), 0.9);
});

test("a target of 0 never produces NaN", () => {
  assert.equal(normalizeValue(0, 0, "number"), 0);
  assert.equal(normalizeValue(5, 0, "number"), 1);
  const metric = { score: normalizeValue(0, 0, "number"), weight: 100 } as MetricWithScore;
  assert.equal(computeOverallScore([metric]), 0);
});
