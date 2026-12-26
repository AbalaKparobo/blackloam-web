// Farm dates are calendar days in Lagos, kept as YYYY-MM-DD text.
// Everything here works in UTC so no computer's time zone can move a date.
const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function formatDay(day: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(toUtc(day));
}

/** Whole days from start to day. The start date itself is day 0. */
export function dayNumber(day: string, start: string): number {
  return Math.round((toUtc(day) - toUtc(start)) / 86_400_000);
}

/** "December" from "2026-12" or a full date. */
export function monthName(month: string, withYear = false): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: withYear ? "numeric" : undefined, timeZone: "UTC" }).format(toUtc(`${month.slice(0, 7)}-01`));
}

/** The month after "2026-12" is "2027-01". */
export function nextMonth(month: string): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

/** Today's calendar date in Lagos, whatever time zone the computer is in. */
export function lagosToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** The farm has gone quiet when the last entry is more than 3 days old in Lagos. */
export function isQuiet(lastEntry: string, now: Date = new Date()): boolean {
  return dayNumber(lagosToday(now), lastEntry) > 3;
}
