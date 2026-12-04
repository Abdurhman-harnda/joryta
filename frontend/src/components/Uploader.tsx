"use client";
import { useI18n } from "@/lib/i18n";
import { useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import Icon from "./Icons";
import { UPLOAD_ALLOWED_EXTENSIONS, UPLOAD_MAX_BYTES, type FileUploadResult } from "@/lib/types";

interface Props {
  userId: string;
  maxMb: number;
  onUploaded: (r: FileUploadResult) => void;
}

export default function Uploader({ userId, maxMb, onUploaded }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string>("");

  async function handle(file?: File) {
    if (!file) return;
    setError("");
    const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
    const limit = Math.min(maxMb * 1024 * 1024, UPLOAD_MAX_BYTES);
    if (!UPLOAD_ALLOWED_EXTENSIONS.includes(ext))
      return setError(t("نوع الملف غير مدعوم. الأنواع المسموحة: {0}", [UPLOAD_ALLOWED_EXTENSIONS.join(" ")]));
    if (file.size > limit) return setError(t("حجم الملف يتجاوز {0} ميغابايت.", [Math.round(limit / 1024 / 1024)]));
    try {
      setProgress(0);
      const r = await api.upload(file, userId, setProgress);
      setDone(r.originalFileName);
      onUploaded(r);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setProgress(null);
    }
  }

  return (
    <div>
      <div
        onClick={() => ref.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center text-sm transition ${
          drag ? "border-brand-600 bg-brand-50" : "border-neutral-300 hover:border-black hover:bg-neutral-50"
        }`}
      >
        {progress !== null ? (
          <div>
            <div className="mb-2">{t("جارٍ الرفع…")} {progress}%</div>
            <div className="h-2 overflow-hidden rounded-full bg-neutral-200">
              <div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : done ? (
          <span className="font-semibold text-brand-700">{t("✓ تم رفع:")} {done} <span className="font-normal text-neutral-500">{t("(اضغط لاستبداله)")}</span></span>
        ) : (
          <span className="block">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-black text-white"><Icon name="upload" /></span>
            <b>{t("اسحب ملف التصميم هنا")}</b> {t("أو اضغط للاختيار")}<br />
            <span className="text-xs text-neutral-500">{UPLOAD_ALLOWED_EXTENSIONS.join(" ")} {t("— حتى")} {maxMb} {t("ميغابايت")}</span></span>
        )}
        <input ref={ref} type="file" hidden accept={UPLOAD_ALLOWED_EXTENSIONS.join(",")} onChange={(e) => handle(e.target.files?.[0])} />
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
