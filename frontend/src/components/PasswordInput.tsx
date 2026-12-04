"use client";
import { useI18n } from "@/lib/i18n";
import { useState } from "react";
import { input } from "@/lib/ui";

export default function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={`${input} !pe-16`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? t("إخفاء كلمة المرور") : t("إظهار كلمة المرور")}
        className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-xs font-semibold text-neutral-500 hover:text-black">{show ? t("إخفاء") : t("إظهار")}</button>
    </div>
  );
}
