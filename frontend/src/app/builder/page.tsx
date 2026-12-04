"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { useUI } from "@/lib/ui-state";
import { flyToCart } from "@/lib/fly";
import { BUILDER_SLUG, PRESETS, defaultSelection, optionIcon, optionImage, phrasesFor, presetSelection } from "@/lib/favors";
import { assetUrl } from "@/lib/api";
import PickTile from "@/components/PickTile";
import Icon from "@/components/Icons";
import Stepper from "@/components/Stepper";
import Uploader from "@/components/Uploader";
import Skeleton from "@/components/Skeleton";
import { btnAccent, btnGhost, input, waLink, money as sar } from "@/lib/ui";
import type { FileUploadResult, ServiceOption } from "@/lib/types";

const TITLES: Record<string, string> = { occasion: "المناسبة", packaging: "التغليف", gifts: "الهدايا", card: "الكرت", qty: "الكمية" };
const QTY = [10, 20, 30, 50];
const hash = (s: string) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36); };

export default function Builder() {
  const { t } = useI18n();
  const { money } = useCurrency();
  const { user } = useAuth();
  const { add, lines } = useCart();
  const toast = useToast();
  const { setCartOpen } = useUI();
  const addBtn = useRef<HTMLButtonElement>(null);
  const { data: service, isLoading, isError } = useQuery({ queryKey: ["service", BUILDER_SLUG], queryFn: () => api.service(BUILDER_SLUG), retry: false });

  const [step, setStep] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const [sel, setSel] = useState<Record<string, number[]>>({});
  const [qty, setQty] = useState(20);
  const [from, setFrom] = useState(""); const [cls, setCls] = useState(""); const [msg, setMsg] = useState(""); const [due, setDue] = useState("");
  const [file, setFile] = useState<FileUploadResult | null>(null);

  const imgQ = useQuery({ queryKey: ["option-images"], queryFn: api.optionImages, staleTime: 60_000 });
  const adminImg = useMemo(() => new Map((imgQ.data ?? []).map((x) => [x.optionId, x.imageUrl])), [imgQ.data]);
  const imgOf = (o: ServiceOption) => (adminImg.get(o.id) ? assetUrl(adminImg.get(o.id)!) : optionImage(o.optionLabelAr));
  const opts = (g: string) => (service?.options ?? []).filter((o) => o.optionGroup === g);
  const hasOcc = (service?.options ?? []).some((o) => o.optionGroup === "occasion");
  const KEYS = useMemo(() => [...(hasOcc ? ["occasion"] : []), "packaging", "gifts", "card", "qty"], [hasOcc]);
  const cur = KEYS[step];
  const byId = useMemo(() => new Map((service?.options ?? []).map((o) => [o.id, o])), [service]);
  const ids = useMemo(() => Object.values(sel).flat().sort((a, b) => a - b), [sel]);
  const pkg = byId.get(sel.packaging?.[0] ?? -1);
  const gifts = (sel.gift_items ?? []).map((i) => byId.get(i)!).filter(Boolean);
  const chosen = ids.map((i) => byId.get(i)!).filter(Boolean);
  const valid = !!pkg && gifts.length > 0;
  const occ = byId.get(sel.occasion?.[0] ?? -1);
  const req = (k: string) => (k === "occasion" ? !!occ : k === "packaging" ? !!pkg : k === "gifts" ? gifts.length > 0 : true);
  const canGo = (i: number) => i <= step || KEYS.slice(0, i).every(req);
  const phrases = phrasesFor(occ?.optionLabelAr);

  const setOne = (g: string, id: number, allowOff = false) => setSel((s) => ({ ...s, [g]: s[g]?.[0] === id && allowOff ? [] : [id] }));
  const setMany = (g: string, id: number) => setSel((s) => { const c = s[g] ?? []; return { ...s, [g]: c.includes(id) ? c.filter((x) => x !== id) : [...c, id] }; });

  useEffect(() => { if (service && Object.keys(sel).length === 0) setSel({ ...defaultSelection(service, ["box_color", "wrap", "card_style"]) }); }, [service]); // eslint-disable-line react-hooks/exhaustive-deps

  const price = useQuery({
    queryKey: ["price", service?.id, ids, qty],
    queryFn: () => api.calculatePrice({ serviceId: service!.id, selectedOptionIds: ids, quantity: qty }),
    enabled: !!service && valid && qty > 0, placeholderData: (p) => p,
  });

  const notes = [from.trim() && `الاسم: ${from.trim()}`, cls.trim() && `الصف: ${cls.trim()}`, msg.trim() && `العبارة: ${msg.trim()}`, due && `أبيها قبل: ${due}`].filter(Boolean).join(" | ");
  const mySets = lines.filter((l) => l.kind === "custom" && l.serviceId === service?.id);

  if (isLoading) return <Skeleton className="mx-auto h-96 max-w-2xl" />;
  if (isError || !service)
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Icon name="gift" className="mx-auto h-14 w-14 text-brand-600" />
        <h1 className="mt-4 text-2xl font-extrabold">{t("الخدمة غير جاهزة بعد")}</h1>
        <p className="mt-2 text-sm text-neutral-500">{t("شغّل ملف joryta_favor_builder.sql على قاعدة البيانات ثم أعد تحميل الصفحة.")}</p>
      </div>
    );

  const preset = (id: string) => { setSel((s) => ({ ...s, ...presetSelection(service, PRESETS.find((p) => p.id === id)!.picks) })); setStep(KEYS.indexOf("qty")); };
  const canNext = req(cur);

  const addToCart = () => {
    if (!price.data || !valid) return;
    add({
      kind: "custom", key: `${service.id}-${ids.join(",")}-${hash(notes)}-${file?.fileId ?? ""}`, serviceId: service.id,
      title: "توزيعة مخصصة", uploadedFileUrl: (file?.fileUrl ?? "").replace(/^https?:\/\/[^/]+/, ""), fileName: file?.originalFileName ?? "",
      selectedOptionIds: ids, optionLabels: chosen.map((o) => o.optionLabelAr), quantity: qty, unitPrice: price.data.finalUnitPrice, notes: notes || null,
    });
    flyToCart(addBtn.current, "/images/favors/bag.jpg");
    setDone(qty);
  };
  const wa = waLink(`هلا جوريتا، أبي ${qty} توزيعة:\n${[pkg?.optionLabelAr, ...gifts.map((g) => g.optionLabelAr)].filter(Boolean).join(" + ")}\n${notes ? notes + "\n" : ""}السعر التقريبي: ${price.data ? sar(price.data.totalAmount) : "—"}`);

  /* ───── finished ───── */
  if (done !== null)
    return (
      <div className="mx-auto max-w-md py-12 text-center">
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-brand-600 text-white shadow-xl shadow-brand-600/30"><Icon name="check" className="h-12 w-12" /></motion.span>
        <h1 className="mt-6 text-3xl font-black">{t("أبشر! انضافت للسلة")}</h1>
        <p className="mt-2 text-neutral-600">{t("{0} توزيعة — {1}", [done, [pkg?.optionLabelAr, ...gifts.map((g) => g.optionLabelAr)].filter(Boolean).map((x) => t(x!)).join(" + ")])}</p>
        {mySets.length > 1 && <p className="mt-1 text-sm text-neutral-500">{t("عندك {0} مجموعات في السلة", [mySets.length])}</p>}
        <div className="mt-8 space-y-3">
          <button className={`${btnAccent} w-full`} onClick={() => setCartOpen(true)}>{t("كمّل الطلب (السلة)")}</button>
          <button className={`${btnGhost} w-full`} onClick={() => { setDone(null); setStep(0); setSel(defaultSelection(service, ["box_color", "wrap", "card_style"])); setFrom(""); setCls(""); setMsg(""); setDue(""); setFile(null); }}>{t("أبي نوع ثاني (مجموعة ثانية)")}</button>
          <button className="w-full py-2 text-sm text-neutral-500 hover:text-black" onClick={() => setDone(null)}>{t("رجوع وتعديل")}</button>
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-2xl pb-40 md:pb-32">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-black sm:text-4xl">{t("جهّز توزيعتك")}</h1>
        <p className="mt-2 text-neutral-500">{t("اختر بالصور، والسعر يطلع لك مباشرة")}</p>
      </div>

      {/* progress */}
      <ol className="mb-8 flex items-center justify-center gap-2">
        {KEYS.map((k, i) => (
          <li key={k} className="flex items-center gap-2">
            <button onClick={() => canGo(i) && setStep(i)} className="flex items-center gap-1.5">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${i < step ? "bg-brand-600 text-white" : i === step ? "bg-black text-white ring-4 ring-brand-100" : "bg-neutral-100 text-neutral-400"}`}>{i < step ? <Icon name="check" className="h-4 w-4" /> : i + 1}</span>
              <span className={`hidden text-sm sm:block ${i === step ? "font-bold" : "text-neutral-400"}`}>{t(TITLES[k])}</span>
            </button>
            {i < KEYS.length - 1 && <span className={`h-0.5 w-5 sm:w-10 ${i < step ? "bg-brand-600" : "bg-neutral-200"}`} />}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.25 }}>
          {cur === "occasion" && (
            <section className="space-y-6">
              <h2 className="text-center text-2xl font-extrabold">{t("لأي مناسبة؟")}</h2>
              <p className="-mt-3 text-center text-sm text-neutral-500">{t("نرتّب لك الخيارات والعبارات على حسب المناسبة")}</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {opts("occasion").map((o) => <PickTile key={o.id} label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={sel.occasion?.[0] === o.id} onClick={() => { setOne("occasion", o.id); setStep(step + 1); }} />)}
              </div>
            </section>
          )}

          {cur === "packaging" && (
            <section className="space-y-8">
              <h2 className="text-center text-2xl font-extrabold">{t("وش تبي تغلّف فيه؟")}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {opts("packaging").map((o) => <PickTile key={o.id} label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={sel.packaging?.[0] === o.id} onClick={() => setOne("packaging", o.id)} />)}
              </div>
              {opts("box_color").length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-center font-bold">{t("اللون اللي يعجبك")}</h3>
                  <div className="grid grid-cols-3 gap-3">
                    {opts("box_color").map((o) => <PickTile key={o.id} compact label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={sel.box_color?.[0] === o.id} onClick={() => setOne("box_color", o.id)} />)}
                  </div>
                </div>
              )}
              {opts("wrap").length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-center font-bold">{t("تبي غلاف شفاف فوقها؟")}</h3>
                  <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
                    {opts("wrap").map((o) => <PickTile key={o.id} compact label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={sel.wrap?.[0] === o.id} onClick={() => setOne("wrap", o.id)} />)}
                  </div>
                </div>
              )}
              <div className="rounded-3xl bg-neutral-50 p-5">
                <div className="mb-3 text-center text-sm font-bold">{t("مستعجل؟ خذ باقة جاهزة 👇")}</div>
                <div className="grid grid-cols-3 gap-3">
                  {PRESETS.map((p) => (
                    <button key={p.id} onClick={() => preset(p.id)} className="rounded-2xl border border-neutral-200 bg-white p-3 text-center transition hover:border-brand-600 hover:shadow-lg">
                      <div className="font-bold">{t(p.name)}</div><div className="text-[11px] text-brand-600">{t(p.tag)}</div>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {cur === "gifts" && (
            <section className="space-y-6">
              <h2 className="text-center text-2xl font-extrabold">{t("وش تبي داخلها؟")}</h2>
              <p className="-mt-3 text-center text-sm text-neutral-500">{t("اضغط على اللي يعجبك — تقدر تختار أكثر من شي")}</p>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {opts("gift_items").map((o) => <PickTile key={o.id} multi label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={(sel.gift_items ?? []).includes(o.id)} onClick={() => setMany("gift_items", o.id)} />)}
              </div>
            </section>
          )}

          {cur === "card" && (
            <section className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-center text-2xl font-extrabold">{t("وش الكرت اللي يناسبك؟")}</h2>
                <div className="grid grid-cols-3 gap-3">
                  {opts("card_style").map((o) => <PickTile key={o.id} compact label={t(o.optionLabelAr)} price={o.priceModifier} img={imgOf(o)} icon={optionIcon(o.optionLabelAr)} on={sel.card_style?.[0] === o.id} onClick={() => setOne("card_style", o.id)} />)}
                </div>
              </div>
              {opts("extras").length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-center font-bold">{t("تبي تزيدها حلاوة؟")} <span className="text-xs font-normal text-neutral-400">{t("(اختياري)")}</span></h3>
                  <div className="flex flex-wrap justify-center gap-2">
                    {opts("extras").map((o) => {
                      const on = (sel.extras ?? []).includes(o.id);
                      return (
                        <button key={o.id} onClick={() => setMany("extras", o.id)} className={`flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-medium transition ${on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-neutral-400"}`}>
                          {on ? <Icon name="check" className="h-4 w-4" /> : <Icon name="plus" className="h-4 w-4" />}{t(o.optionLabelAr)}<span className="text-xs opacity-60">+{money(o.priceModifier)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {cur === "qty" && (
            <section className="space-y-7">
              <div className="space-y-4 text-center">
                <h2 className="text-2xl font-extrabold">{t("كم توزيعة تبي؟")}</h2>
                <div className="flex justify-center"><Stepper value={qty} min={1} onChange={setQty} /></div>
                <div className="flex justify-center gap-2">
                  {QTY.map((n) => <button key={n} onClick={() => setQty(n)} className={`rounded-full border px-4 py-1.5 text-sm transition ${qty === n ? "border-black bg-black text-white" : "border-neutral-200 hover:border-black"}`}>{n}</button>)}
                </div>
              </div>

              <div className="space-y-3 rounded-3xl bg-neutral-50 p-5">
                <h3 className="text-center font-bold">{t("اكتب الاسم على الكرت")} <span className="text-xs font-normal text-neutral-400">{t("(اختياري)")}</span></h3>
                <div className="grid grid-cols-2 gap-3">
                  <input className={input} maxLength={40} value={from} onChange={(e) => setFrom(e.target.value)} placeholder={t("الاسم")} />
                  <input className={input} maxLength={20} value={cls} onChange={(e) => setCls(e.target.value)} placeholder={t("الصف")} />
                </div>
                <input className={input} maxLength={120} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t("العبارة اللي تبيها")} />
                <div className="flex flex-wrap justify-center gap-2">
                  {phrases.map((p) => <button key={p} onClick={() => setMsg(p)} className="rounded-full bg-white px-3 py-1 text-xs text-neutral-600 shadow-sm transition hover:text-brand-600">{p}</button>)}
                </div>
                <details className="group pt-1 text-sm">
                  <summary className="cursor-pointer list-none text-center font-medium text-brand-600">{t("عندك قائمة أسماء أو موعد معيّن؟")}</summary>
                  <div className="mt-3 space-y-3">
                    <label className="block"><span className="mb-1 block text-neutral-500">{t("أبيها قبل")}</span><input type="date" className={input} min={new Date().toISOString().slice(0, 10)} value={due} onChange={(e) => setDue(e.target.value)} /></label>
                    {user
                      ? file ? <p className="rounded-xl bg-brand-50 p-3 text-brand-700">📎 {file.originalFileName}</p> : <Uploader userId={user.id} maxMb={service.maxFileSizeMb} onUploaded={setFile} />
                      : <p className="rounded-xl bg-white p-3 text-center text-neutral-600"><Link href="/login?next=/builder" className="font-bold text-brand-600 underline">{t("سجّل دخولك")}</Link> {t("عشان ترفع قائمة الأسماء")}</p>}
                  </div>
                </details>
              </div>

              {/* summary */}
              <div className="rounded-3xl border border-neutral-200 p-5">
                <div className="mb-3 font-bold">{t("توزيعتك")}</div>
                <div className="flex flex-wrap gap-2">
                  {chosen.map((o) => (
                    <span key={o.id} className="flex items-center gap-2 rounded-full bg-neutral-100 py-1 pe-3 ps-1 text-xs font-medium">
                      <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-white">{imgOf(o) ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imgOf(o)!} alt="" className="h-full w-full object-cover" /> : <Icon name={optionIcon(o.optionLabelAr)} className="h-4 w-4 text-brand-600" />}</span>
                      {t(o.optionLabelAr)}
                    </span>
                  ))}
                </div>
                <details className="mt-4 text-sm"><summary className="cursor-pointer text-neutral-500">{t("تفاصيل السعر")}</summary>
                  <dl className="mt-2 space-y-1">
                    <div className="flex justify-between"><dt className="text-neutral-500">{t("تجهيز وتجميع")}</dt><dd>{money(service.basePrice)}</dd></div>
                    {chosen.filter((o) => o.priceModifier > 0).map((o) => <div key={o.id} className="flex justify-between"><dt className="text-neutral-500">{t(o.optionLabelAr)}</dt><dd>{money(o.priceModifier)}</dd></div>)}
                  </dl>
                </details>
                {wa && <a href={wa} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-neutral-600 hover:text-black"><Icon name="whatsapp" className="h-4 w-4" /> {t("أرسل التصميم لنا في واتساب")}</a>}
              </div>
              {price.isError && <p className="text-center text-sm text-red-600">{errorMessage(price.error)}</p>}
            </section>
          )}
        </motion.div>
      </AnimatePresence>

      {/* bottom bar */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-neutral-200 bg-white/95 backdrop-blur-xl md:bottom-0">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-neutral-300 hover:border-black" aria-label={t("رجوع")}><Icon name="arrow" className="h-5 w-5 rotate-180" /></button>}
          <div className="min-w-0 flex-1">
            {valid && price.data
              ? <><div className="text-xs text-neutral-500">{money(price.data.finalUnitPrice)} {t("للتوزيعة ×")} {qty}</div><div className={`text-2xl font-black text-brand-600 transition ${price.isFetching ? "opacity-40" : ""}`}>{money(price.data.totalAmount)}</div></>
              : <div className="text-sm text-neutral-500">{!pkg ? t("اختر التغليف عشان نبدأ") : t("اختر هدية وحدة على الأقل")}</div>}
          </div>
          {step < KEYS.length - 1
            ? <button className={`${btnAccent} !px-8`} disabled={!canNext} onClick={() => setStep(step + 1)}>{t("التالي")}</button>
            : <button ref={addBtn} className={`${btnAccent} !px-8`} disabled={!price.data || !valid} onClick={addToCart}>{t("ضيفها للسلة")}</button>}
        </div>
      </div>
    </div>
  );
}
