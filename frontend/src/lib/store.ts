/** Store settings you may want to change. Set in .env.local or edit the defaults here. */
export const CUTOFF_HOUR = Number(process.env.NEXT_PUBLIC_CUTOFF_HOUR ?? 15);   // same-day delivery cut-off (24h clock, Riyadh time). PLACEHOLDER: set your real time.

/** Minutes until today's cut-off in Riyadh time (negative = already passed). */
export function minutesToCutoff(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return CUTOFF_HOUR * 60 - (h * 60 + m);
}
