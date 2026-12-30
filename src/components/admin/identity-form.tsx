"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui";
import { pick, type Locale } from "@/lib/i18n";
import { assetUrl } from "@/lib/assets";
import { MediaPicker } from "@/components/admin/media-picker";

type Identity = {
  logoKey: string;
  colorPrimary: string;
  colorAccent: string;
  colorBackground: string;
};

const DEFAULT_LOGO = "/brand/logo-512.png";

export function IdentityForm({ initial, locale }: { initial: Identity; locale: Locale }) {
  const router = useRouter();
  const [values, setValues] = useState<Identity>(initial);
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof Identity>(key: K, value: Identity[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setBusy(true);
    setState(null);
    try {
      const response = await fetch("/api/admin/identity", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || "failed");
      setValues(data.identity);
      setState({ tone: "green", text: pick(locale, "تم الحفظ. الألوان والشعار ظاهرين على الموقع الآن.", "Saved. The logo and colours are live now.") });
      router.refresh();
    } catch {
      setState({ tone: "red", text: pick(locale, "لم يتم الحفظ، حاول مرة أخرى.", "Could not save, try again.") });
    }
    setBusy(false);
  }

  const colors: Array<{ key: "colorPrimary" | "colorAccent" | "colorBackground"; ar: string; en: string }> = [
    { key: "colorPrimary", ar: "اللون الأساسي (الأزرق)", en: "Primary colour (blue)" },
    { key: "colorAccent", ar: "اللون الثانوي (السماوي)", en: "Accent colour (cyan)" },
    { key: "colorBackground", ar: "لون الخلفية الغامق", en: "Background colour" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-sm font-semibold text-white">{pick(locale, "الشعار", "Logo")}</p>
        <div className="flex flex-wrap items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={assetUrl(values.logoKey) || DEFAULT_LOGO}
            alt="BODA"
            className="h-16 w-16 rounded-full bg-ink-800 object-contain ring-1 ring-white/10"
          />
          <MediaPicker locale={locale} onPick={(url) => set("logoKey", url)} label={pick(locale, "اختر شعاراً من المكتبة", "Pick a logo from the library")} />
          <button type="button" className="btn-ghost btn-sm" onClick={() => set("logoKey", DEFAULT_LOGO)}>
            {pick(locale, "الشعار الأصلي", "Default logo")}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-silver/45">
          {pick(locale, "يظهر في الهيدر والفوتر وصفحات الدخول والشهادات.", "Shown in the header, footer, sign-in pages and certificates.")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {colors.map((item) => (
          <div key={item.key}>
            <p className="mb-2 text-xs font-semibold text-silver/70">{pick(locale, item.ar, item.en)}</p>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={values[item.key]}
                onChange={(event) => set(item.key, event.target.value.toUpperCase())}
                className="h-10 w-12 cursor-pointer rounded-lg border border-white/10 bg-transparent"
                aria-label={pick(locale, item.ar, item.en)}
              />
              <input
                value={values[item.key]}
                onChange={(event) => set(item.key, event.target.value.toUpperCase())}
                className="input w-28 font-mono text-xs uppercase"
                maxLength={7}
              />
            </div>
          </div>
        ))}
      </div>

      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary btn-sm" onClick={() => void save()} disabled={busy}>
          {busy ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "حفظ الهوية", "Save identity")}
        </button>
        <button
          type="button"
          className="btn-ghost btn-sm"
          onClick={() =>
            setValues({ logoKey: DEFAULT_LOGO, colorPrimary: "#005BFF", colorAccent: "#00BFFF", colorBackground: "#03050A" })
          }
        >
          {pick(locale, "الألوان الأصلية", "Default colours")}
        </button>
      </div>
    </div>
  );
}
