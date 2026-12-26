import assert from "node:assert/strict";
import { test } from "node:test";
import { dayNumber, formatDay, isQuiet, lagosToday, monthName, nextMonth } from "../src/lib/dates.ts";
import { naira } from "../src/lib/money.ts";
import { isRealDay, lagosToday as toolToday } from "../tools/days.mjs";

test("dates are Lagos calendar dates", () => {
  assert.equal(formatDay("2026-12-26"), "26 December 2026");
  assert.equal(dayNumber("2026-12-26", "2026-12-23"), 3);
  assert.equal(monthName("2026-12", true), "December 2026");
  assert.equal(nextMonth("2026-12"), "2027-01");
  assert.equal(nextMonth("2026-09"), "2026-10");
  for (const today of [lagosToday, toolToday]) {
    assert.equal(today(new Date("2026-12-26T22:59:59Z")), "2026-12-26");
    assert.equal(today(new Date("2026-12-26T23:00:00Z")), "2026-12-27"); // midnight in Lagos
  }
});

test("the farm is quiet from day 4 in Lagos", () => {
  assert.equal(isQuiet("2026-12-26", new Date("2026-12-29T22:59:59Z")), false);
  assert.equal(isQuiet("2026-12-26", new Date("2026-12-29T23:00:00Z")), true);
});

test("impossible days are refused", () => {
  assert.equal(isRealDay("2028-02-29"), true);
  for (const bad of ["2026-02-29", "2026-13-01", "26-12-2026", "2026-12-2", undefined]) assert.equal(isRealDay(bad), false);
});

test("naira", () => {
  assert.equal(naira(0), "₦0");
  assert.equal(naira(1250000), "₦1,250,000");
  assert.equal(naira(99.5), "₦99.50");
});
