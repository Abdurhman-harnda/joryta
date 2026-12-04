export const money = (n: number) =>
  `${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.س`;

const base =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40";
export const btn = `${base} bg-black text-white hover:bg-neutral-800`;
export const btnAccent = `${base} bg-brand-600 text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700`;
export const btnGhost = `${base} border border-neutral-300 bg-white text-black hover:border-black`;
export const input =
  "w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-neutral-400 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10";
export const card = "rounded-2xl border border-neutral-200 bg-white";
export const cardHover = `${card} transition duration-300 hover:-translate-y-1 hover:border-neutral-300 hover:shadow-xl hover:shadow-neutral-200/70`;
export const eyebrow = "text-xs font-semibold tracking-wide text-brand-600";

export const STATUS_AR: Record<string, string> = {
  PendingPayment: "بانتظار الدفع",
  PendingProofApproval: "بانتظار اعتماد التصميم",
  InProduction: "قيد التنفيذ",
  ReadyForShipping: "جاهز للشحن",
  Shipped: "تم الشحن",
  Completed: "مكتمل",
  Cancelled: "ملغي",
};
export const STATUS_STYLE: Record<string, string> = {
  PendingPayment: "bg-neutral-100 text-neutral-700",
  PendingProofApproval: "bg-brand-100 text-brand-700",
  InProduction: "bg-neutral-900 text-white",
  ReadyForShipping: "bg-neutral-900 text-white",
  Shipped: "bg-neutral-900 text-white",
  Completed: "bg-black text-white",
  Cancelled: "bg-neutral-100 text-neutral-400 line-through",
};
export const GROUP_AR: Record<string, string> = {
  paper_type: "نوع الورق",
  binding_type: "نوع التجليد",
  folding: "الطي",
  size: "المقاس",
  color: "الألوان",
  packaging: "التغليف",
  gift_items: "الهدايا",
  card_style: "الكرت",
  extras: "إضافات",
  occasion: "المناسبة",
  box_color: "لون الصندوق",
  wrap: "الغلاف",
};

export const REQ_STATUS_AR: Record<string, string> = {
  pending: "قيد المراجعة", quoted: "تم تسعير الطلب", approved: "تمت الموافقة", rejected: "غير مقبول",
  in_progress: "قيد التنفيذ", completed: "مكتمل", cancelled: "ملغي",
};
export const REQ_STATUS_STYLE: Record<string, string> = {
  pending: "bg-neutral-100 text-neutral-700", quoted: "bg-brand-100 text-brand-700", approved: "bg-brand-600 text-white",
  rejected: "bg-red-50 text-red-600", in_progress: "bg-neutral-900 text-white", completed: "bg-black text-white", cancelled: "bg-neutral-100 text-neutral-400 line-through",
};
export const REQ_TYPE_AR: Record<string, string> = { project: "مشروع جامعي", model: "مجسم", other: "طلب آخر" };
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP;
export const waLink = (text: string) => (WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}` : null);

/** Saudi mobile (05xxxxxxxx / +9665… / 9665…) → wa.me link, optional prefilled text. */
export function customerWaLink(phone: string | null | undefined, text?: string) {
  let d = (phone ?? "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "966" + d.slice(1);
  else if (d.startsWith("5") && d.length === 9) d = "966" + d;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
