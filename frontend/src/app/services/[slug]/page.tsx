"use client";
import { useI18n } from "@/lib/i18n";
import { useCurrency } from "@/lib/currency";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { BUILDER_SLUG } from "@/lib/favors";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useToast } from "@/lib/toast";
import { useUI } from "@/lib/ui-state";
import Uploader from "@/components/Uploader";
import Stepper from "@/components/Stepper";
import Icon from "@/components/Icons";
import Skeleton from "@/components/Skeleton";
import { GROUP_AR, btnAccent, card } from "@/lib/ui";
import type { FileUploadResult, ServiceOption } from "@/lib/types";

const Num = ({ n }: { n: number }) => (
  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black text-xs font-bold text-white">{n}</span>
);

export default function ServicePage() {
  const { t } = useI18n();
  const { money } = useCurrency();
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  useEffect(() => { if (slug === BUILDER_SLUG) router.replace("/builder"); }, [slug, router]);
  const toast = useToast();
  const { setCartOpen } = useUI();
  const { user } = useAuth();
  const { add } = useCart();
  const { data: service, isLoading, isError } = useQuery({ queryKey: ["service", slug], queryFn: () => api.service(slug) });

  const [selected, setSelected] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);
  const [file, setFile] = useState<FileUploadResult | null>(null);

  useEffect(() => {
    if (!service) return;
    const d: Record<string, number> = {};
    service.options.filter((o) => o.isDefault).forEach((o) => (d[o.optionGroup] = o.id));
    setSelected(d);
  }, [service]);

  const groups = useMemo(() => {
    const g: Record<string, ServiceOption[]> = {};
    service?.options.forEach((o) => (g[o.optionGroup] ??= []).push(o));
    return g;
  }, [service]);

  const ids = Object.values(selected).sort((a, b) => a - b);
  const price = useQuery({
    queryKey: ["price", service?.id, ids, qty],
    queryFn: () => api.calculatePrice({ serviceId: service!.id, selectedOptionIds: ids, quantity: qty }),
    enabled: !!service && qty > 0,
    placeholderData: (prev) => prev,
  });

  if (isLoading) return <div className="grid gap-8 lg:grid-cols-3"><Skeleton className="h-96 lg:col-span-2" /><Skeleton className="h-80" /></div>;
  if (isError || !service) return <p className="text-red-600">{t("الخدمة غير موجودة.")}</p>;

  const needsFile = service.requiresFileUpload && !file;
  const addToCart = () => {
    if (!price.data) return;
    add({
      kind: "custom",
      key: `${service.id}-${file?.fileId ?? "nofile"}-${ids.join(",")}`,
      serviceId: service.id,
      title: service.serviceNameAr,
      uploadedFileUrl: (file?.fileUrl ?? "").replace(/^https?:\/\/[^/]+/, ""),
      fileName: file?.originalFileName ?? "",
      selectedOptionIds: ids,
      optionLabels: ids.map((id) => service.options.find((o) => o.id === id)!.optionLabelAr),
      quantity: qty,
      unitPrice: price.data.finalUnitPrice,
    });
    toast(t("تمت الإضافة إلى السلة"));
    setCartOpen(true);
  };
  const groupEntries = Object.entries(groups);

  return (
    <div>
      <nav className="mb-6 text-sm text-neutral-500"><Link href="/#services" className="hover:text-black">{t("خدمات الطباعة")}</Link> <span className="mx-1">/</span> {t(service.serviceNameAr)}</nav>
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-3xl bg-black p-8 text-white">
            <h1 className="text-3xl font-extrabold">{t(service.serviceNameAr)}</h1>
            {service.descriptionAr && <p className="mt-2 leading-8 text-neutral-400">{t(service.descriptionAr)}</p>}
          </div>

          {groupEntries.map(([group, opts], i) => (
            <section key={group} className={`${card} p-5`}>
              <h2 className="mb-4 flex items-center gap-3 font-bold"><Num n={i + 1} /> {t(GROUP_AR[group] ?? group)}</h2>
              <div className="flex flex-wrap gap-2.5">
                {opts.map((o) => {
                  const on = selected[group] === o.id;
                  return (
                    <button key={o.id} onClick={() => setSelected((s) => ({ ...s, [group]: o.id }))}
                      className={`flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition ${on ? "border-brand-600 bg-brand-50 text-brand-700" : "border-neutral-200 hover:border-neutral-400"}`}>
                      {on && <Icon name="check" className="h-4 w-4" />}
                      {t(o.optionLabelAr)}
                      {o.priceModifier !== 0 && <span className="text-xs font-normal opacity-70">{o.priceModifier > 0 ? "+" : ""}{money(o.priceModifier)}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          {service.requiresFileUpload && (
            <section className={`${card} p-5`}>
              <h2 className="mb-4 flex items-center gap-3 font-bold"><Num n={groupEntries.length + 1} /> {t("ملف التصميم")}</h2>
              {user ? (
                <Uploader userId={user.id} maxMb={service.maxFileSizeMb} onUploaded={setFile} />
              ) : (
                <div className="rounded-2xl bg-neutral-50 p-6 text-center text-sm text-neutral-600">
                  <Link href={`/login?next=/services/${slug}`} className="font-bold text-brand-600 underline">{t("سجّل الدخول")}</Link> {t("لرفع ملف التصميم.")}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className={`${card} h-fit space-y-5 p-6 shadow-xl shadow-neutral-200/60 lg:sticky lg:top-24`}>
          <h2 className="font-bold">{t("ملخص الطلب")}</h2>
          <div className="flex items-center justify-between"><span className="text-sm text-neutral-500">{t("الكمية")}</span><Stepper value={qty} onChange={setQty} /></div>
          <dl className="space-y-2 border-t border-neutral-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-neutral-500">{t("السعر الأساسي")}</dt><dd>{price.data ? money(price.data.baseUnitPrice) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-500">{t("الخيارات")}</dt><dd>{price.data ? money(price.data.optionsModifierTotal) : "—"}</dd></div>
            <div className="flex justify-between"><dt className="text-neutral-500">{t("سعر الوحدة")}</dt><dd className="font-semibold">{price.data ? money(price.data.finalUnitPrice) : "—"}</dd></div>
          </dl>
          <div className="flex items-end justify-between border-t border-dashed border-neutral-200 pt-4">
            <span className="text-sm text-neutral-500">{t("الإجمالي")}</span>
            <span className={`text-3xl font-extrabold text-brand-600 transition ${price.isFetching ? "opacity-40" : ""}`}>{price.data ? money(price.data.totalAmount) : "—"}</span>
          </div>
          {price.isError && <p className="text-sm text-red-600">{errorMessage(price.error)}</p>}
          <button className={`${btnAccent} w-full`} disabled={!price.data || needsFile} onClick={addToCart}>{t("أضف إلى السلة")}</button>
          {needsFile && <p className="text-center text-xs text-neutral-500">{t("ارفع ملف التصميم لإكمال الطلب.")}</p>}
          <p className="flex items-center justify-center gap-2 text-xs text-neutral-500"><Icon name="eye" className="h-4 w-4" /> {t("قد نرسل لك معاينة قبل الطباعة عند الحاجة • طباعة خلال 24 ساعة")}</p>
        </aside>
      </div>
      {price.data && (
        <div className="fixed inset-x-0 bottom-16 z-30 flex items-center justify-between gap-3 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur-xl md:hidden">
          <div><div className="text-xs text-neutral-500">{t("الإجمالي")}</div><div className="text-xl font-extrabold text-brand-600">{money(price.data.totalAmount)}</div></div>
          <button className={`${btnAccent} !px-6`} disabled={needsFile} onClick={addToCart}>{needsFile ? t("ارفع الملف أولاً") : t("أضف إلى السلة")}</button>
        </div>
      )}
    </div>
  );
}
