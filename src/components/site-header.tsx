"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n";
import { pick } from "@/lib/i18n";

type HeaderUser = { id: string; name: string; role: string } | null;

export function SiteHeader({ logoUrl, user, locale, unread = 0 }: { user: HeaderUser; locale: Locale; unread?: number; logoUrl?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const nav = [
    { href: "/", label: pick(locale, "الرئيسية", "Home") },
    { href: "/courses", label: pick(locale, "الكورسات", "Courses") },
    { href: "/paths", label: pick(locale, "المسارات", "Paths") },
    { href: "/projects", label: pick(locale, "المشاريع", "Projects") },
    { href: "/community", label: pick(locale, "المجتمع", "Community") },
    ...(user ? [{ href: "/dashboard", label: pick(locale, "لوحتي", "My dashboard") }] : []),
    ...(user ? [{ href: "/achievements", label: pick(locale, "إنجازاتي", "Achievements") }] : []),
    ...(user?.role === "ADMIN"
      ? [{ href: "/admin", label: pick(locale, "لوحة التحكم", "Admin") }]
      : []),
  ];

  async function switchLocale() {
    const next = locale === "ar" ? "en" : "ar";
    await fetch("/api/locale", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale: next }),
    });
    router.refresh();
  }

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-50 border-b border-white/5 bg-ink/80 backdrop-blur-xl">
      <div className="container-boda flex h-16 items-center justify-between gap-4 sm:h-20">
        <Link href="/" className="flex items-center gap-3" aria-label="BODA SOFTWARE SOLUTIONS">
          <BrandLogo size={38} src={logoUrl} className="ring-1 ring-white/10" />
          <span className="flex flex-col leading-none">
            <span className="font-display text-sm font-extrabold tracking-wide text-white sm:text-base">
              BODA
            </span>
            <span className="text-[10px] font-semibold tracking-[0.18em] text-sky/80">
              SOFTWARE SOLUTIONS
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold transition",
                isActive(item.href)
                  ? "bg-white/5 text-white"
                  : "text-silver/65 hover:bg-white/5 hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle locale={locale} />
          <button
            type="button"
            onClick={switchLocale}
            className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] font-bold text-silver/70 transition hover:border-electric/50 hover:text-white"
            aria-label={pick(locale, "تغيير اللغة", "Switch language")}
          >
            {locale === "ar" ? "EN" : "ع"}
          </button>

          {user ? (
            <Link
              href="/notifications"
              className="relative rounded-lg border border-white/10 p-2 text-silver/70 transition hover:border-electric/50 hover:text-white"
              aria-label={pick(locale, "الإشعارات", "Notifications")}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {unread > 0 ? (
                <span className="absolute -top-1.5 -end-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-electric px-1 text-[9px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              ) : null}
            </Link>
          ) : null}

          {user ? (
            <>
              <Link href="/dashboard" className="btn-ghost btn-sm hidden sm:inline-flex">
                <span className="max-w-[9rem] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                disabled={busy}
                className="btn-ghost btn-sm hidden sm:inline-flex"
              >
                {busy ? "..." : pick(locale, "خروج", "Log out")}
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm hidden sm:inline-flex">
                {pick(locale, "تسجيل الدخول", "Log in")}
              </Link>
              <Link href="/signup" className="btn-primary btn-sm hidden sm:inline-flex">
                {pick(locale, "إنشاء حساب", "Sign up")}
              </Link>
            </>
          )}

          <button
            type="button"
            className="rounded-lg border border-white/10 p-2 text-silver/80 md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={pick(locale, "القائمة", "Menu")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {open ? (
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-white/5 bg-ink-900/95 md:hidden">
          <div className="container-boda flex flex-col gap-1 py-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-semibold",
                  isActive(item.href) ? "bg-white/5 text-white" : "text-silver/75"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2 border-t border-white/5 pt-3">
              {user ? (
                <>
                  <Link href="/dashboard" className="btn-ghost w-full">
                    {pick(locale, "لوحتي", "My dashboard")}
                  </Link>
                  <Link href="/notifications" className="btn-ghost w-full">
                    {pick(locale, "الإشعارات", "Notifications")}
                  </Link>
                  <button type="button" onClick={logout} disabled={busy} className="btn-ghost w-full">
                    {pick(locale, "تسجيل الخروج", "Log out")}
                  </button>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn-ghost w-full">
                    {pick(locale, "تسجيل الدخول", "Log in")}
                  </Link>
                  <Link href="/signup" className="btn-primary w-full">
                    {pick(locale, "إنشاء حساب", "Sign up")}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
