import { cache } from "react";

/** Server-side fetches used only for share previews (title/photo shown when a link is sent on WhatsApp, Snapchat, Google…). */
const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5192";
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

async function get<T>(path: string): Promise<T | null> {
  try {
    const r = await fetch(`${API}/api/v1${path}`, { next: { revalidate: 60 } });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}
export const abs = (u?: string | null) => (!u ? undefined : /^https?:\/\//.test(u) ? u : `${API}${u.startsWith("/") ? "" : "/"}${u}`);

export const getProduct = cache((id: string) =>
  get<{ id: string; titleAr: string; descriptionAr: string | null; basePrice: number; stockQuantity: number; images: { imageUrl: string }[] }>(`/products/${id}`));
export const getService = cache((slug: string) =>
  get<{ serviceNameAr: string; descriptionAr: string | null; basePrice: number }>(`/services/${slug}`));
