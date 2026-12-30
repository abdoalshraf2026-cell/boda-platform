/** Home page section keys and their labels. Safe on the client. */
export const HOME_SECTIONS: { key: string; ar: string; en: string }[] = [
  { key: "hero", ar: "الواجهة الترحيبية", en: "Hero" },
  { key: "banners", ar: "البانرات الإعلانية", en: "Ad banners" },
  { key: "news", ar: "آخر الأخبار", en: "News" },
  { key: "features", ar: "لماذا BODA", en: "Why BODA" },
  { key: "tracks", ar: "المسارات التعليمية", en: "Learning tracks" },
  { key: "courses", ar: "الكورسات", en: "Courses" },
  { key: "paths", ar: "المسارات المرتبة", en: "Learning paths" },
  { key: "mostWatched", ar: "الأكثر مشاهدة", en: "Most watched" },
  { key: "projects", ar: "مشاريع الطلاب", en: "Student projects" },
  { key: "reviews", ar: "آراء الطلاب", en: "Student reviews" },
  { key: "team", ar: "تواصل مع الفريق", en: "Contact the team" },
  { key: "cta", ar: "قسم الدعوة للتسجيل", en: "Sign-up call to action" },
];

export const DEFAULT_SECTION_ORDER = HOME_SECTIONS.map((section) => section.key).join(",");

export function parseSectionOrder(value: string): string[] {
  const known = HOME_SECTIONS.map((section) => section.key);
  const parts = (value || "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => known.includes(part));
  const missingBanners = !parts.includes("banners");
  for (const key of known) if (!parts.includes(key)) parts.push(key);
  // Advertising banners belong directly under the hero the first time they appear;
  // once the admin reorders the list their choice is kept as saved.
  if (missingBanners) {
    const bannerIndex = parts.indexOf("banners");
    const heroIndex = parts.indexOf("hero");
    if (bannerIndex > -1 && heroIndex > -1 && bannerIndex !== heroIndex + 1) {
      parts.splice(bannerIndex, 1);
      parts.splice(heroIndex + 1, 0, "banners");
    }
  }
  return parts;
}

export function parseHidden(value: string): string[] {
  return (value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}
