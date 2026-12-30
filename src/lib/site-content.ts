import "server-only";
import { prisma } from "./db";
import { DEFAULT_SECTION_ORDER, HOME_SECTIONS, parseHidden, parseSectionOrder } from "./home-sections";

export { HOME_SECTIONS, parseHidden, parseSectionOrder };

export type SiteContent = {
  heroTitleAr: string;
  heroTitleEn: string;
  heroTextAr: string;
  heroTextEn: string;
  primaryCtaAr: string;
  primaryCtaEn: string;
  secondaryCtaAr: string;
  secondaryCtaEn: string;
  heroImageKey: string;
  heroImageAltAr: string;
  heroImageAltEn: string;
  loginImageKey: string;
  coursesImageKey: string;
  projectsImageKey: string;
  dashboardImageKey: string;
  sectionOrder: string;
  hiddenSections: string;
};

export const DEFAULT_CONTENT: SiteContent = {
  heroTitleAr: "ابدأ رحلتك في عالم البرمجة واصنع مستقبلك بنفسك.",
  heroTitleEn: "Start your journey in programming and build your own future.",
  heroTextAr:
    "تعلم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي من الصفر حتى الاحتراف من خلال كورسات عملية ودروس منظمة ومشاريع حقيقية.",
  heroTextEn:
    "Learn programming, web and app development and AI from zero to professional level through practical courses, organised lessons and real projects.",
  primaryCtaAr: "ابدأ التعلم الآن",
  primaryCtaEn: "Start learning now",
  secondaryCtaAr: "استكشف الكورسات",
  secondaryCtaEn: "Explore courses",
  heroImageKey: "",
  heroImageAltAr: "BODA SOFTWARE SOLUTIONS",
  heroImageAltEn: "BODA SOFTWARE SOLUTIONS",
  loginImageKey: "",
  coursesImageKey: "",
  projectsImageKey: "",
  dashboardImageKey: "",
  sectionOrder: DEFAULT_SECTION_ORDER,
  hiddenSections: "",
};

export async function getSiteContent(): Promise<SiteContent> {
  const rows = await prisma.setting.findMany({ where: { key: { startsWith: "home." } } });
  const content: SiteContent = { ...DEFAULT_CONTENT };
  for (const row of rows) {
    const key = row.key.replace("home.", "") as keyof SiteContent;
    if (key in content && typeof row.value === "string") {
      content[key] = row.value;
    }
  }
  return content;
}

export async function updateSiteContent(patch: Partial<SiteContent>): Promise<SiteContent> {
  const entries = Object.entries(patch).filter(([key]) => key in DEFAULT_CONTENT);
  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.setting.upsert({
        where: { key: `home.${key}` },
        create: { key: `home.${key}`, value: String(value ?? "") },
        update: { value: String(value ?? "") },
      })
    )
  );
  return getSiteContent();
}
