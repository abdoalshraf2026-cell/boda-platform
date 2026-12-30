"use client";

import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

type Item = { id: string; name: string; url: string };

/** Opens the media library in a sheet and returns the chosen image's path. */
export function MediaPicker({
  locale,
  onPick,
  label,
}: {
  locale: Locale;
  onPick: (url: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);

  async function load() {
    setOpen(true);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      setItems(
        Array.isArray(data.items)
          ? data.items.map((item: { id: string; name: string; url?: string | null }) => ({
              id: item.id,
              name: item.name,
              url: item.url ?? `/api/media-file/${item.id}`,
            }))
          : []
      );
    } catch {
      setItems([]);
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" onClick={() => void load()} className="btn-ghost btn-sm">
        {label ?? pick(locale, "من المكتبة", "From the library")}
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/80 p-3 backdrop-blur-sm sm:items-center">
          <div className="glass max-h-[80vh] w-full max-w-lg overflow-hidden p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{pick(locale, "مكتبة الوسائط", "Media library")}</p>
              <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
                {pick(locale, "إغلاق", "Close")}
              </button>
            </div>
            {busy ? (
              <p className="py-6 text-center text-xs text-silver/50">{pick(locale, "جارٍ التحميل...", "Loading...")}</p>
            ) : items.length === 0 ? (
              <p className="py-6 text-center text-xs text-silver/50">
                {pick(locale, "المكتبة فاضية. ارفع صورة من صفحة الوسائط.", "The library is empty. Upload one from the Media page.")}
              </p>
            ) : (
              <ul className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onPick(item.url);
                        setOpen(false);
                      }}
                      className="block w-full overflow-hidden rounded-lg border border-white/10 transition hover:border-electric/60"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt={item.name} className="aspect-square w-full bg-ink-900 object-contain" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
