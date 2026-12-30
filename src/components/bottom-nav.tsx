"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Phone-only bottom bar: four destinations reachable with a thumb. */
export function BottomNav({ locale, loggedIn }: { locale: Locale; loggedIn: boolean }) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: pick(locale, "الرئيسية", "Home"), icon: "M3 11l9-8 9 8M5 10v10h14V10" },
    { href: "/courses", label: pick(locale, "الكورسات", "Courses"), icon: "M4 5h16v14H4zM8 9h8M8 13h5" },
    { href: "/paths", label: pick(locale, "المسارات", "Paths"), icon: "M4 6h6v6H4zM14 12h6v6h-6zM7 12v3h7" },
    loggedIn
      ? { href: "/dashboard", label: pick(locale, "لوحتي", "Mine"), icon: "M12 4a4 4 0 110 8 4 4 0 010-8M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" }
      : { href: "/login", label: pick(locale, "دخول", "Log in"), icon: "M10 17l5-5-5-5M15 12H3M14 4h6v16h-6" },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
      aria-label={pick(locale, "تنقل سريع", "Quick navigation")}
    >
      <ul className="flex items-stretch">
        {items.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold transition",
                  active ? "text-electric-400" : "text-silver/60"
                )}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={item.icon} />
                </svg>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
