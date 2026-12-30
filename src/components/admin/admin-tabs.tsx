"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function AdminTabs({ locale }: { locale: Locale }) {
  const pathname = usePathname();

  const tabs = [
    { href: "/admin", label: pick(locale, "نظرة عامة", "Overview"), exact: true },
    { href: "/admin/courses", label: pick(locale, "الكورسات", "Courses") },
    { href: "/admin/students", label: pick(locale, "الطلاب", "Students") },
    { href: "/admin/requests", label: pick(locale, "طلبات الفتح", "Unlock requests") },
    { href: "/admin/projects", label: pick(locale, "المشاريع", "Projects") },
    { href: "/admin/community", label: pick(locale, "المجتمع", "Community") },
    { href: "/admin/messages", label: pick(locale, "الرسائل", "Messages") },
    { href: "/admin/faq", label: pick(locale, "الأسئلة", "FAQ") },
    { href: "/admin/announcements", label: pick(locale, "الإعلانات", "News") },
    { href: "/admin/content", label: pick(locale, "الصفحة الرئيسية", "Home page") },
    { href: "/admin/reviews", label: pick(locale, "التقييمات", "Reviews") },
    { href: "/admin/appearance", label: pick(locale, "الهوية والإعلانات", "Identity & banners") },
    { href: "/admin/media", label: pick(locale, "الوسائط", "Media") },
    { href: "/admin/paths", label: pick(locale, "المسارات", "Paths") },
  ];

  return (
    <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.03] p-1">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "shrink-0 rounded-lg px-4 py-2 text-sm font-semibold transition",
              active ? "bg-electric text-white shadow-glow-sm" : "text-silver/65 hover:bg-white/5 hover:text-white"
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
