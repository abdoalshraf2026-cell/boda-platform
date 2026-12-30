"use client";

import { useEffect, useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: string }> };

const DISMISS_KEY = "boda-install-dismissed";

/**
 * Install entry for the web app. Registers the service worker, shows a small
 * banner until the app is installed, and opens the right steps for Android and
 * iPhone when the browser has no native prompt to offer.
 */
export function InstallApp({ locale }: { locale: Locale }) {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const register = () => {
        navigator.serviceWorker.register("/sw.js").catch(() => null);
      };
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const ua = window.navigator.userAgent;
    const isIos = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && "ontouchend" in document);
    setIos(isIos);

    let dismissed = false;
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      dismissed = false;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallEvent);
      if (!dismissed) setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    // Chrome fires beforeinstallprompt when it can install; iPhone never does,
    // so the entry point is shown either way and the sheet carries the steps.
    if (!dismissed) setVisible(true);

    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismiss() {
    setVisible(false);
    setSheet(false);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  async function start() {
    if (prompt) {
      await prompt.prompt();
      setVisible(false);
      return;
    }
    setSheet(true);
  }

  if (!visible && !sheet) return null;

  return (
    <>
      {visible && !sheet ? (
        <div className="fixed inset-x-3 bottom-[4.75rem] z-40 mx-auto max-w-md md:inset-x-auto md:bottom-4 md:end-4">
          <div className="glass flex items-center gap-3 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white">
                {pick(locale, "ثبّت المنصة كتطبيق", "Install the platform as an app")}
              </p>
              <p className="mt-0.5 text-[11px] leading-5 text-silver/55">
                {pick(locale, "أيقونة على شاشة موبايلك، وتفتح فول سكرين.", "An icon on your phone, opening fullscreen.")}
              </p>
            </div>
            <button type="button" onClick={() => void start()} className="btn-primary btn-sm shrink-0">
              {pick(locale, "تثبيت", "Install")}
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label={pick(locale, "إغلاق", "Close")}
              className="text-silver/40 transition hover:text-white"
            >
              ×
            </button>
          </div>
        </div>
      ) : null}

      {sheet ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/80 p-3 backdrop-blur-sm sm:items-center">
          <div className="glass w-full max-w-md p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">{pick(locale, "تثبيت التطبيق", "Install the app")}</p>
              <button type="button" onClick={() => setSheet(false)} className="btn-ghost btn-sm">
                {pick(locale, "إغلاق", "Close")}
              </button>
            </div>

            {ios ? (
              <ol className="space-y-3 text-sm leading-7 text-silver/75">
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">1.</span>
                  <span>
                    {pick(locale, "افتح الموقع في سفاري (مش كروم).", "Open the site in Safari, not Chrome.")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">2.</span>
                  <span>
                    {pick(locale, "دوس على زرار المشاركة (المربع اللي فيه سهم لفوق) تحت في النص.", "Tap Share (the square with an arrow) in the bottom bar.")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">3.</span>
                  <span>{pick(locale, "اختار «إضافة إلى الشاشة الرئيسية».", "Choose «Add to Home Screen».")}</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">4.</span>
                  <span>{pick(locale, "دوس «إضافة». الأيقونة هتظهر على شاشتك.", "Tap «Add». The icon appears on your screen.")}</span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm leading-7 text-silver/75">
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">1.</span>
                  <span>{pick(locale, "افتح الموقع في كروم على الأندرويد.", "Open the site in Chrome on Android.")}</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">2.</span>
                  <span>
                    {pick(locale, "دوس على الثلاث نقط فوق على اليمين.", "Tap the three dots at the top right.")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">3.</span>
                  <span>{pick(locale, "اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».", "Choose «Install app» or «Add to Home screen».")}</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-electric-400">4.</span>
                  <span>{pick(locale, "أكد، والأيقونة هتظهر مع تطبيقاتك.", "Confirm, and the icon appears with your apps.")}</span>
                </li>
              </ol>
            )}

            <button type="button" onClick={dismiss} className="btn-ghost btn-sm mt-4 w-full">
              {pick(locale, "مش دلوقتي", "Not now")}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
