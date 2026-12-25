// Run with `bun test`.

import assert from "node:assert/strict";
import { test } from "node:test";
import { currencySymbol, formatCurrency } from "./currency";
import { formatValue, getInputUnit } from "./history";
import { cmToFeetInches, convertUnit, feetInchesToCm, formatPerBodyWeight, kgToLb, lbToKg } from "./units";

test("imperial heights and weights survive a round trip", () => {
  for (let inches = 40; inches <= 98; inches++) {
    const feet = Math.floor(inches / 12);
    const cm = feetInchesToCm(feet, inches % 12);
    assert.deepEqual(cmToFeetInches(cm), { feet, inches: inches % 12 });
  }
  for (let lb = 67; lb <= 661; lb++) assert.equal(kgToLb(lbToKg(lb)), lb);
});

test("inches never round up to 12", () => {
  assert.deepEqual(cmToFeetInches(182.87), { feet: 6, inches: 0 });
});

test("units convert only within the same kind", () => {
  assert.equal(convertUnit(1.5, "hrs", "mins"), 90);
  assert.equal(convertUnit(8, "glasses", " L "), 2);
  assert.equal(convertUnit(8, "glasses", "mins"), 8);
  assert.equal(convertUnit(8, "glasses", null), 8);
  assert.equal(formatPerBodyWeight([1.6, 2.2], "imperial"), "0.73–1 g/lb");
});

test("money uses the profile currency unless the item has its own symbol", () => {
  assert.equal(formatValue(1200, "currency", null, "EUR"), "€1,200");
  assert.equal(formatValue(12.5, "currency", "$", "GBP"), "£12.50");
  assert.equal(formatValue(500, "currency", "US$", "EUR"), "US$500");
  assert.equal(formatValue(500, "currency", null, null), "500");
  assert.equal(formatCurrency(1500, "JPY"), "¥1,500");
  assert.equal(currencySymbol("INR"), "₹");
  assert.equal(currencySymbol(null), "");
  assert.equal(getInputUnit("currency", "$", "EUR"), "€");
  assert.equal(getInputUnit("percentage", null, "EUR"), "%");
});
