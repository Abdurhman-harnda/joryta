/** +9665xxxxxxxx / 9665xxxxxxxx / 5xxxxxxxx / ٠٥٠… → 05xxxxxxxx. Anything that is not a Saudi mobile is returned unchanged. */
export function normalizePhone(v: string): string {
  const ar = "٠١٢٣٤٥٦٧٨٩";
  let d = v.trim().replace(/[٠-٩]/g, (c) => String(ar.indexOf(c))).replace(/[\s\-()]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("00")) d = d.slice(2);
  if (/^9665\d{8}$/.test(d)) return "0" + d.slice(3);
  if (/^5\d{8}$/.test(d)) return "0" + d;
  return /^05\d{8}$/.test(d) ? d : v.trim();
}
export const isSaudiMobile = (v: string) => /^05\d{8}$/.test(v);
