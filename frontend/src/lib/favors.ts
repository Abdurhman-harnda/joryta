import type { IconName } from "@/components/Icons";
import type { CustomService } from "./types";

/** The "design your own favor" service (service id 5 in joryta_favor_builder.sql). */
export const BUILDER_SLUG = "build-favor";
export const serviceHref = (slug: string) => (slug === BUILDER_SLUG ? "/builder" : `/services/${slug}`);

/** single = pick exactly one, multi = pick any number */
export const GROUPS: { key: string; title: string; hint: string; mode: "single" | "multi"; required: boolean }[] = [
  { key: "packaging", title: "اختر التغليف", hint: "اختر واحداً", mode: "single", required: true },
  { key: "gift_items", title: "اختر الهدايا بداخله", hint: "اختر ما تريد — كل هدية تُضاف لكل توزيعة", mode: "multi", required: true },
  { key: "card_style", title: "اختر الكرت", hint: "اختر واحداً", mode: "single", required: false },
  { key: "extras", title: "لمسات إضافية", hint: "اختياري", mode: "multi", required: false },
];

export function optionIcon(label: string): IconName {
  if (label.includes("المعلم") || label.includes("مدرسية")) return "note";
  if (label.includes("الوطني")) return "party";
  if (label.includes("تخرج")) return "sparkle";
  if (label.includes("مولود") || label.includes("عائلية")) return "heart";
  if (label.includes("مناسبة")) return "gift";
  if (label.includes("غلاف")) return "shield";
  if (label.includes("أزرق") || label.includes("وردي") || label.includes("أبيض")) return "package";
  if (label.includes("مسبحة")) return "sparkle";
  if (label.includes("قلم")) return "pen";
  if (label.includes("مبخرة")) return "flame";
  if (label.includes("عود")) return "leaf";
  if (label.includes("شوكولاتة")) return "heart";
  if (label.includes("حقيبة")) return "bag";
  if (label.includes("علبة")) return "package";
  if (label.includes("كيس")) return "gift";
  if (label.includes("كرت")) return "note";
  if (label.includes("شريط")) return "party";
  if (label.includes("ملصق")) return "tag";
  return "shield";
}

export function optionImage(label: string): string | null {
  if (label.includes("مسبحة")) return "/images/favors/misbaha.jpg";
  if (label.includes("قلم")) return "/images/favors/pen.jpg";
  if (label.includes("مبخرة")) return "/images/favors/incense.jpg";
  if (label.includes("عود")) return "/images/favors/wood.jpg";
  if (label.includes("حقيبة")) return "/images/favors/bag.jpg";
  return null;
}

/** Short ready-made sentences for the card, matched to the occasion the customer picked. */
export function phrasesFor(occasion?: string): string[] {
  const o = occasion ?? "";
  if (o.includes("المعلم")) return ["شكراً معلمي", "بعطائك تبنى أجيال وتنهض الأمم", "جزاك الله خير الجزاء"];
  if (o.includes("الوطني")) return ["وطني.. فخري وعزي", "كل عام ووطننا بخير", "نفخر بك يا وطن"];
  if (o.includes("تخرج")) return ["مبروك التخرج", "ألف مبروك النجاح", "بداية الطريق.. وفقك الله"];
  if (o.includes("مولود") || o.includes("عائلية")) return ["مبروك المولود", "الله يجعله من الصالحين", "نوّرتوا الدنيا"];
  if (o.includes("مدرسية")) return ["شكراً لجهودكم", "بالعلم نرتقي", "يوم دراسي سعيد"];
  return ["شكراً من القلب", "كل عام وأنتم بخير", "نوّرتونا"];
}
export const PHRASES = phrasesFor();

/** Ready-made combos. Labels must match the option labels in the SQL. */
export const PRESETS: { id: string; name: string; tag: string; picks: Record<string, string[]> }[] = [
  { id: "eco", name: "اقتصادية", tag: "خفيفة وعملية", picks: { packaging: ["كيس شفاف مع بطاقة"], gift_items: ["قلم"], card_style: ["كرت إهداء كلاسيكي"], extras: [] } },
  { id: "elegant", name: "أنيقة", tag: "الأكثر طلباً", picks: { packaging: ["حقيبة هدية بنافذة وحبل"], gift_items: ["مسبحة بشرابة", "مبخرة صغيرة"], card_style: ["كرت إهداء كلاسيكي"], extras: [] } },
  { id: "luxury", name: "فاخرة", tag: "للمميزين", picks: { packaging: ["حقيبة هدية بنافذة وحبل"], gift_items: ["مسبحة بشرابة", "مبخرة صغيرة", "قطعة عود", "قلم"], card_style: ["كرت بعبارات تحفيزية"], extras: ["شريط هدية", "ملصق الاسم على الغلاف"] } },
];

/** Pre-select the default option of every "pick one" group that must always have a value (colour, wrap, card…). */
export function defaultSelection(service: CustomService, groups: string[]): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const g of groups) { const d = service.options.find((o) => o.optionGroup === g && o.isDefault); if (d) out[g] = [d.id]; }
  return out;
}

export function presetSelection(service: CustomService, picks: Record<string, string[]>): Record<string, number[]> {
  const out: Record<string, number[]> = {};
  for (const [g, labels] of Object.entries(picks))
    out[g] = service.options.filter((o) => o.optionGroup === g && labels.includes(o.optionLabelAr)).map((o) => o.id);
  return out;
}
