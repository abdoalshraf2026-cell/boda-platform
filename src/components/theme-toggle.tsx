"use client";

import { useEffect, useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

type Theme = "dark" | "light";

function apply(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem("boda-theme", theme);
  } catch {
    /* private mode */
  }
}

export function ThemeToggle({ locale }: { locale: Locale }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const stored = (localStorage.getItem("boda-theme") as Theme | null) ?? "dark";
    setTheme(stored);
    apply(stored);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    apply(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sm text-silver transition hover:border-electric/50 hover:text-white"
      aria-label={pick(locale, theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن", theme === "dark" ? "Light mode" : "Dark mode")}
      title={pick(locale, theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن", theme === "dark" ? "Light mode" : "Dark mode")}
    >
      {theme === "dark" ? "☀" : "☾"}
    </button>
  );
}
