/** ₦1,250,000. Kobo show only when there are some. */
export function naira(amount: number): string {
  const kobo = Number.isInteger(amount) ? 0 : 2;
  return `₦${amount.toLocaleString("en-GB", { minimumFractionDigits: kobo, maximumFractionDigits: kobo })}`;
}
