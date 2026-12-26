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
