import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard, levelLabel } from "@/components/course-card";
import { Badge, BrandLogo, Card, SectionHeading, TelegramIcon } from "@/components/ui";
import { listCategories, listPublishedCourses } from "@/lib/courses";
import { formatNumber, pick } from "@/lib/i18n";
import { headers } from "next/headers";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/site-content";
import { parseHidden, parseSectionOrder } from "@/lib/home-sections";
import { listVisiblePaths } from "@/lib/paths";
import { assetUrl } from "@/lib/assets";
import { AdBannerStrip } from "@/components/ad-banner";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  alternateName: "BODA",
  url: SITE_URL,
  logo: `${SITE_URL}/icons/icon-512.png`,
  image: `${SITE_URL}${OG_IMAGE}`,
  description:
    "منصة BODA SOFTWARE SOLUTIONS لتعليم البرمجة وتطوير المواقع والتطبيقات والذكاء الاصطناعي من الصفر حتى الاحتراف.",
  sameAs: [] as string[],
};

const websiteLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "ar",
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/courses?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default async function HomePage() {
  const locale = await getLocale();
  const content = await getSiteContent();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const paths = await listVisiblePaths();
  const order = parseSectionOrder(content.sectionOrder);
  const hidden = new Set(parseHidden(content.hiddenSections));
  const orderOf = (key: string) => {
    const index = order.indexOf(key);
    return index === -1 ? 90 : index;
  };
  const sectionStyle = (key: string) => ({
    order: orderOf(key),
    ...(hidden.has(key) ? { display: "none" as const } : {}),
  });

  const [categories, courses, lessonCount, announcements, banners, mostWatched, projects, topReviews, reviewCount] = await Promise.all([
    listCategories(),
    listPublishedCourses({ take: 6 }),
    prisma.lesson.count({ where: { isPublished: true, course: { isPublished: true } } }),
    prisma.announcement.findMany({
      where: { isPublished: true, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] },
      orderBy: [{ isPinned: "desc" }, { publishAt: "desc" }, { createdAt: "desc" }],
      take: 2,
    }),
    prisma.banner.findMany({ where: { placement: "home", active: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], take: 4 }),
    prisma.course.findMany({
      where: { isPublished: true },
      orderBy: [{ enrollments: { _count: "desc" } }, { createdAt: "desc" }],
      take: 3,
      include: { category: true, _count: { select: { lessons: true, enrollments: true } } },
    }),
    prisma.project.findMany({ where: { isPublished: true }, orderBy: [{ isFeatured: "desc" }, { order: "asc" }, { createdAt: "desc" }], take: 3 }),
    prisma.review.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, rating: true, body: true, user: { select: { name: true } }, course: { select: { titleAr: true, titleEn: true } } },
    }),
    prisma.review.count({ where: { status: "APPROVED" } }),
  ]);

  const features = [
    {
      title: pick(locale, "تعلم من الصفر", "Start from zero"),
      text: pick(locale, "مسار واضح يبدأ من الأساسيات ولا يفترض أي خبرة سابقة.", "A clear path that starts at the basics with no prior experience assumed."),
      icon: "M4 19V5m0 14h16M8 15l3-4 3 2 4-6",
    },
    {
      title: pick(locale, "فيديوهات تعليمية منظمة", "Structured video lessons"),
      text: pick(locale, "كل كورس مقسم إلى أقسام ودروس مرتبة تشاهدها بالترتيب.", "Every course is split into ordered sections and lessons."),
      icon: "M4 6h16v12H4zM10 9l5 3-5 3z",
    },
    {
      title: pick(locale, "تطبيق عملي", "Hands-on practice"),
      text: pick(locale, "اكتب الكود بنفسك في كل درس، لا مشاهدة فقط.", "You write the code yourself in every lesson, not just watch."),
      icon: "M8 8l-4 4 4 4m8-8 4 4-4 4",
    },
    {
      title: pick(locale, "مشاريع حقيقية", "Real projects"),
      text: pick(locale, "مشاريع كاملة تبنيها خطوة بخطوة وتضيفها لسجلك.", "Complete projects built step by step and added to your portfolio."),
      icon: "M3 7h18v12H3zM8 7V5h8v2",
    },
    {
      title: pick(locale, "متابعة التقدم", "Progress tracking"),
      text: pick(locale, "نسبة إنجازك محفوظة تلقائياً وتكمل من حيث توقفت.", "Your progress is saved automatically and you resume where you stopped."),
      icon: "M4 18V9m5 9V5m5 13v-7m5 7V7",
    },
    {
      title: pick(locale, "شهادات إتمام", "Completion certificates"),
      text: pick(locale, "شهادة برقم فريد عند إكمال الكورس واجتياز الاختبار.", "A certificate with a unique number when you finish and pass the quiz."),
      icon: "M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.7 7.1 18.2l.9-5.5-4-3.9L9.5 8z",
    },
  ];

  const shownCategories = categories.filter((category) => category._count.courses > 0);

  const stats = [
    { value: formatNumber(courses.length, locale), label: pick(locale, "كورس متاح", "courses available") },
    { value: formatNumber(lessonCount, locale), label: pick(locale, "درس منظم", "organised lessons") },
    { value: formatNumber(paths.length, locale), label: pick(locale, "مسار مرتب", "ordered paths") },
  ];

  return (
    <div className="flex flex-col">
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd).replace(/</g, "\\u003c") }} />
      {/* HERO */}
      <section style={sectionStyle("hero")} className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-brand-radial" />
        <div className="pointer-events-none absolute inset-0 bg-grid-faint bg-[size:48px_48px] opacity-[0.35]" />
        <div className="tech-bg pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-boda relative grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-electric/30 bg-electric/10 px-3 py-1.5">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky" />
              <span className="text-[11px] font-bold tracking-wide text-sky">
                BODA SOFTWARE SOLUTIONS · Code Your Ideas
              </span>
            </div>
            <h1 className="text-3xl leading-[1.35] sm:text-4xl sm:leading-[1.3] lg:text-5xl lg:leading-[1.25]">
              {pick(locale, content.heroTitleAr, content.heroTitleEn)}
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-8 text-silver/70 sm:text-base">
              {pick(locale, content.heroTextAr, content.heroTextEn)}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="btn-primary px-7 py-3.5 text-base">
                {pick(locale, content.primaryCtaAr, content.primaryCtaEn)}
              </Link>
              <Link href="/courses" className="btn-ghost px-7 py-3.5 text-base">
                {pick(locale, content.secondaryCtaAr, content.secondaryCtaEn)}
              </Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                  <p className="font-display text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-[10px] leading-4 text-silver/50">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Technical hero panel: a top band on phones, a side panel on desktop */}
          <div className="relative order-first animate-fade-up lg:order-none">
            {content.heroImageKey ? (
              <div className="relative">
                <div className="hero-photo relative overflow-hidden rounded-2xl border border-white/10">
                  {/* the photo keeps its own ratio, so there are no letterbox bands */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={assetUrl(content.heroImageKey)}
                    alt={pick(locale, content.heroImageAltAr, content.heroImageAltEn)}
                    className="block h-auto w-full"
                  />
                </div>
              </div>
            ) : (
              <>
            <div className="absolute -inset-6 rounded-[2rem] bg-electric/20 blur-3xl" aria-hidden="true" />
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-800/90 shadow-glow">
              <div className="flex items-center gap-2 border-b border-white/5 bg-ink-700/80 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                <span className="ms-3 font-mono text-[11px] text-silver/40">boda/first-website/index.html</span>
              </div>
              <pre
                dir="ltr"
                className="overflow-x-auto p-5 font-mono text-[12px] leading-7 text-silver/80 sm:text-[13px]"
              >
                <code>
                  <span className="text-sky/60">{"<!DOCTYPE html>"}</span>
                  {"\n"}
                  <span className="text-electric-400">{"<html"}</span>{" "}
                  <span className="text-amber-300">lang</span>=
                  <span className="text-emerald-300">{'"ar"'}</span>
                  <span className="text-electric-400">{">"}</span>
                  {"\n  "}
                  <span className="text-electric-400">{"<body>"}</span>
                  {"\n    "}
                  <span className="text-electric-400">{"<h1>"}</span>
                  <span className="text-white">Code Your Ideas</span>
                  <span className="text-electric-400">{"</h1>"}</span>
                  {"\n    "}
                  <span className="text-electric-400">{"<p>"}</span>
                  <span className="text-white">Build Your Future</span>
                  <span className="text-electric-400">{"</p>"}</span>
                  {"\n    "}
                  <span className="text-electric-400">{"<script>"}</span>
                  {"\n      "}
                  <span className="text-purple-300">const</span>{" "}
                  <span className="text-sky">future</span> = <span className="text-amber-300">await</span>{" "}
                  <span className="text-emerald-300">boda</span>.<span className="text-sky">learn</span>();
                  {"\n    "}
                  <span className="text-electric-400">{"</script>"}</span>
                  {"\n  "}
                  <span className="text-electric-400">{"</body>"}</span>
                  {"\n"}
                  <span className="text-electric-400">{"</html>"}</span>
                </code>
              </pre>
              <div className="flex items-center justify-between border-t border-white/5 bg-ink-700/60 px-4 py-2.5">
                <span className="flex items-center gap-2 text-[11px] text-silver/50">
                  <BrandLogo size={18} />
                  BODA · Live preview
                </span>
                <span className="font-mono text-[11px] text-emerald-300">● ready</span>
              </div>
            </div>
              </>
            )}
          </div>
        </div>
      </section>

      {banners.length ? (
        <section style={sectionStyle("banners")} className="container-boda pb-2 pt-2">
          <AdBannerStrip banners={banners} locale={locale} />
        </section>
      ) : null}

      {announcements.length ? (
        <section style={sectionStyle("news")} className="container-boda -mt-4 pb-2">
          <div className="space-y-2">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-sky/25 bg-sky/[0.06] px-4 py-3"
              >
                <Badge tone={item.isPinned ? "amber" : "sky"}>
                  {item.isPinned ? pick(locale, "مهم", "Important") : pick(locale, "إعلان", "News")}
                </Badge>
                {item.imageKey ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={assetUrl(item.imageKey)} alt="" className="h-10 w-16 rounded-lg object-cover ring-1 ring-white/10" />
                ) : null}
                <p className="text-sm font-semibold text-white">{pick(locale, item.titleAr, item.titleEn)}</p>
                <p className="line-clamp-1 flex-1 text-xs text-silver/60">{pick(locale, item.bodyAr, item.bodyEn)}</p>
                <Link href="/announcements" className="text-[11px] font-semibold text-sky hover:text-white">
                  {pick(locale, "كل الإعلانات", "All news")}
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* FEATURES */}
      <section style={sectionStyle("features")} className="container-boda py-12 sm:py-16">
        <SectionHeading
          eyebrow={pick(locale, "لماذا BODA", "Why BODA")}
          title={pick(locale, "كل ما تحتاجه لتتعلم البرمجة بشكل صحيح", "Everything you need to learn programming properly")}
          text={pick(
            locale,
            "محتوى منظم، تطبيق عملي، ومتابعة حقيقية لتقدمك حتى تصل إلى مشروعك الأول.",
            "Organised content, real practice and genuine progress tracking until your first project."
          )}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="card-hover p-5">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-electric/30 bg-electric/10 text-electric-400">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d={feature.icon} />
                </svg>
              </div>
              <h3 className="text-base">{feature.title}</h3>
              <p className="mt-2 text-sm leading-7 text-silver/60">{feature.text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CATEGORIES: only when at least one category actually has a course */}
      {shownCategories.length ? (
      <section style={sectionStyle("tracks")} className="container-boda py-12 sm:py-16">
        <SectionHeading
          eyebrow={pick(locale, "المسارات", "Tracks")}
          title={pick(locale, "اختر مسارك وابدأ", "Choose your track")}
          action={
            <Link href="/courses" className="btn-ghost btn-sm">
              {pick(locale, "كل الكورسات", "All courses")}
            </Link>
          }
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shownCategories.map((category) => (
            <Link
              key={category.id}
              href={`/courses?category=${category.slug}`}
              className="card card-hover flex items-start justify-between gap-4 p-5"
            >
              <div>
                <h3 className="text-base">{pick(locale, category.nameAr, category.nameEn)}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-silver/55">
                  {pick(locale, category.descriptionAr ?? "", category.descriptionEn ?? "")}
                </p>
                <p className="mt-3 text-xs font-semibold text-sky">
                  {category._count.courses} {pick(locale, "كورس", "courses")}
                </p>
              </div>
              <span className="mt-1 text-electric-400">↗</span>
            </Link>
          ))}
        </div>
      </section>
      ) : null}

      {/* COURSES */}
      <section style={sectionStyle("courses")} className="container-boda py-12 sm:py-16">
        <SectionHeading
          eyebrow={pick(locale, "الكورسات", "Courses")}
          title={pick(locale, "كورسات متاحة الآن", "Available courses")}
          text={pick(
            locale,
            "ابدأ بأي كورس، تابع دروسك بالفيديو، وتقدمك يُحفظ تلقائياً.",
            "Start any course, follow the video lessons, and your progress is saved automatically."
          )}
          action={
            <Link href="/courses" className="btn-ghost btn-sm">
              {pick(locale, "تصفح الكل", "Browse all")}
            </Link>
          }
        />
        {courses.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} locale={locale} />
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <p className="text-sm text-silver/60">
              {pick(
                locale,
                "لا توجد كورسات منشورة بعد. سجّل دخولك كمسؤول لإضافة أول كورس.",
                "No published courses yet. Log in as admin to add the first one."
              )}
            </p>
          </Card>
        )}
      </section>

      {reviewCount >= 3 && topReviews.length ? (
        <section style={sectionStyle("reviews")} className="container-boda py-10">
          <SectionHeading
            eyebrow={pick(locale, "آراء الطلاب", "Student reviews")}
            title={pick(locale, "الطلاب بيقولوا إيه", "What students say")}
            text={pick(locale, "تقييمات حقيقية من طلاب مسجلين، منشورة بعد المراجعة.", "Real reviews from enrolled students, published after review.")}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {topReviews.map((review) => (
              <Card key={review.id} className="p-5">
                <p className="text-[11px] font-semibold text-amber-300">{"★".repeat(review.rating)}</p>
                {review.body ? (
                  <p className="mt-2 line-clamp-4 text-sm leading-7 text-silver/70">{review.body}</p>
                ) : null}
                <p className="mt-3 text-xs font-semibold text-white">{review.user.name.split(" ")[0]}</p>
                <p className="text-[11px] text-silver/45">{pick(locale, review.course.titleAr, review.course.titleEn)}</p>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {mostWatched.length ? (
      <section style={sectionStyle("mostWatched")} className="container-boda py-10">
        <SectionHeading
          eyebrow={pick(locale, "الأكثر مشاهدة", "Most watched")}
          title={pick(locale, "الكورسات اللي الناس بتبدأ بيها", "The courses people start with")}
          text={pick(locale, "مرتبة حسب عدد الطلاب المسجلين فعلاً.", "Ordered by how many students actually enrolled.")}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mostWatched.map((course) => (
            <CourseCard key={course.id} course={course} locale={locale} />
          ))}
        </div>
      </section>
    ) : null}

    {projects.length ? (
      <section style={sectionStyle("projects")} className="container-boda py-10">
        <SectionHeading
          eyebrow={pick(locale, "مشاريع", "Projects")}
          title={pick(locale, "مشاريع الطلاب", "Student projects")}
          text={pick(locale, "مشاريع حقيقية اتبنت داخل الكورسات.", "Real projects built inside the courses.")}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Card key={project.id} className="card-hover p-5">
              <p className="text-[11px] font-semibold text-sky">{project.track}</p>
              <h3 className="mt-2 text-base">{pick(locale, project.titleAr, project.titleEn)}</h3>
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-silver/60">{pick(locale, project.briefAr, project.briefEn)}</p>
            </Card>
          ))}
        </div>
      </section>
    ) : null}

    <section style={sectionStyle("team")} className="container-boda py-10">
      <div className="glass flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky">{pick(locale, "تواصل", "Contact")}</p>
          <h3 className="mt-1 text-lg">{pick(locale, "كلم فريق BODA مباشرة", "Talk to the BODA team directly")}</h3>
          <p className="mt-2 max-w-xl text-sm leading-7 text-silver/60">
            {pick(locale, "أي سؤال عن الكورسات أو الدفع أو مشروعك، ابعتلنا على تليجرام.", "Any question about the courses, payment or your project, message us on Telegram.")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="https://t.me/Abdo_ai22" target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm gap-2">
            <TelegramIcon size={16} />
            @Abdo_ai22
          </a>
          <Link href="/contact" className="btn-ghost btn-sm">{pick(locale, "صفحة التواصل", "Contact page")}</Link>
        </div>
      </div>
    </section>

      {/* LEARNING PATHS */}
      {paths.length ? (
      <section style={sectionStyle("paths")} className="container-boda py-12 sm:py-16">
          <SectionHeading
            eyebrow={pick(locale, "المسارات", "Paths")}
            title={pick(locale, "امشي في مسار واضح", "Follow a clear path")}
            text={pick(
              locale,
              "كل مسار مجموعة كورسات بالترتيب، تعرف منه خطوتك الجاية بدل ما تحتار تبدأ منين.",
              "Each path is an ordered set of courses, so you know your next step instead of wondering where to start."
            )}
            action={
              <Link href="/paths" className="btn-ghost btn-sm">
                {pick(locale, "كل المسارات", "All paths")}
              </Link>
            }
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {paths.slice(0, 4).map((path) => (
              <Link key={path.id} href={`/paths/${path.slug}`} className="card card-hover block p-5">
                <div className="mb-2 flex items-center gap-2">
                  <Badge tone="blue">{levelLabel(path.level, locale)}</Badge>
                  <span className="text-[11px] text-silver/50">
                    {path.courses.length} {pick(locale, "كورس", "courses")}
                  </span>
                </div>
                <h3 className="text-base text-white">{pick(locale, path.titleAr, path.titleEn)}</h3>
                {path.descriptionAr ? (
                  <p className="mt-2 line-clamp-2 text-xs leading-6 text-silver/60">
                    {pick(locale, path.descriptionAr, path.descriptionEn ?? "")}
                  </p>
                ) : null}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* CTA */}
      <section style={sectionStyle("cta")} className="container-boda py-12 sm:py-16">
        <div className="relative overflow-hidden rounded-3xl border border-electric/25 bg-gradient-to-br from-electric/20 via-ink-800 to-ink-900 p-8 sm:p-12">
          <div className="absolute inset-0 bg-grid-faint bg-[size:32px_32px] opacity-20" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl">
                {pick(locale, "جاهز تبني أول مشروع لك؟", "Ready to build your first project?")}
              </h2>
              <p className="mt-3 text-sm leading-7 text-silver/70">
                {pick(
                  locale,
                  "أنشئ حسابك مجاناً وابدأ من أول درس. كل تقدمك محفوظ، وتكمل من أي جهاز.",
                  "Create your free account and start from the first lesson. Progress is saved across devices."
                )}
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href="/signup" className="btn-primary px-7 py-3.5">
                {pick(locale, "إنشاء حساب مجاني", "Create free account")}
              </Link>
              <a
                href="https://t.me/Abdo_ai22"
                target="_blank"
                rel="noreferrer noopener"
                className="btn-ghost px-7 py-3.5"
              >
                <TelegramIcon />
                {pick(locale, "تواصل معنا", "Talk to us")}
              </a>
            </div>
          </div>
          <div className="relative mt-8 flex flex-wrap items-center gap-3">
            <Badge tone="sky">Code</Badge>
            <Badge tone="blue">Develop</Badge>
            <Badge tone="neutral">Innovate</Badge>
          </div>
        </div>
      </section>
    </div>
  );
}
