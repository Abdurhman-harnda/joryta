/** "Recently viewed" products, kept in this browser only. */
export interface RecentItem { id: string; title: string; image: string | null; price: number }
const KEY = "joryta_recent";
export function readRecent(): RecentItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
}
export function pushRecent(it: RecentItem) {
  try { localStorage.setItem(KEY, JSON.stringify([it, ...readRecent().filter((x) => x.id !== it.id)].slice(0, 8))); } catch { /* ignore */ }
}
