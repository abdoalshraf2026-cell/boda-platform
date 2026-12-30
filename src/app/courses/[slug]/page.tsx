import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverImage, levelLabel } from "@/components/course-card";
import { EnrollButton } from "@/components/enroll-button";
import { SaveButton } from "@/components/save-button";
import { Badge, Card, ProgressBar } from "@/components/ui";
import { getAccessRequest, isPaidCourse, payTelegramOf, payWalletOf, priceLabel } from "@/lib/access";
import {
  canAccessCourse,
  getCourseBySlug,
  getEnrollment,
  progressForCourses,
} from "@/lib/courses";
import { formatClock, formatDurationLabel, pick } from "@/lib/i18n";
import { headers } from "next/headers";
import { getLocale } from "@/lib/locale";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { ReviewForm } from "@/components/review-form";
import { assetUrl } from "@/lib/assets";
import { OG_IMAGE, SITE_URL } from "@/lib/site-url";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) return { title: "الكورس غير موجود" };
  const description = course.summaryAr ?? course.descriptionAr?.slice(0, 155) ?? undefined;
  const image = `/og/course/${course.slug}`;
  return {
    title: course.titleAr,
    description,
    alternates: { canonical: `/courses/${course.slug}` },
    openGraph: {
      title: course.titleAr,
      description,
      type: "article",
      url: `/courses/${course.slug}`,
      images: [{ url: image, width: 1200, height: 630, alt: course.titleAr }],
    },
    twitter: {
      card: "summary_large_image",
      title: course.titleAr,
      description,
      images: [image],
    },
  };
}

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const locale = await getLocale();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const user = await getCurrentUser();
  if (!course.isPublished && user?.role !== "ADMIN") notFound();

  const [enrollment, progress] = await Promise.all([
    user ? getEnrollment(user.id, course.id) : Promise.resolve(null),
    user ? progressForCourses(user.id, [course.id]).then((map) => map.get(course.id)) : Promise.resolve(null),
  ]);
  const hasAccess = user ? await canAccessCourse(user, course.id) : false;
  const isSaved = user
    ? Boolean(await prisma.favorite.findFirst({ where: { userId: user.id, courseId: course.id } }))
    : false;
  const pendingRequest =
    user && !hasAccess && isPaidCourse(course) ? await getAccessRequest(user.id, course.id) : null;

  const [approvedReviews, ownReview] = await Promise.all([
    prisma.review.findMany({
      where: { courseId: course.id, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, rating: true, body: true, createdAt: true, user: { select: { name: true } } },
    }),
    user ? prisma.review.findUnique({ where: { userId_courseId: { userId: user.id, courseId: course.id } }, select: { rating: true, body: true, status: true } }) : null,
  ]);
  const reviewCount = await prisma.review.count({ where: { courseId: course.id, status: "APPROVED" } });
  const reviewAverage = approvedReviews.length
    ? Math.round((approvedReviews.reduce((total, review) => total + review.rating, 0) / approvedReviews.length) * 10) / 10
    : 0;

  const lessons = course.sections.flatMap((section) => section.lessons);
  const resumeTarget =
    (enrollment?.lastLessonId
      ? lessons.find((lesson) => lesson.id === enrollment.lastLessonId)
      : null) ??
    lessons.find((lesson) => lesson.id !== enrollment?.lastLessonId) ??
    lessons[0];

  const totalVideoSeconds = lessons.reduce((total, lesson) => total + lesson.durationSeconds, 0);
  const hasVideoTime = totalVideoSeconds > 0;
  const durationMinutes = hasVideoTime
    ? course.durationMinutes || Math.round(totalVideoSeconds / 60)
    : 0;
  // A course made of reading pages has no running time; count the pages instead.
  const pagesFromLessons = lessons.reduce((total, lesson) => {
    if (lesson.kind !== "READING" || !lesson.pagesJson) return total;
    try {
      const parsed = JSON.parse(lesson.pagesJson);
      return total + (Array.isArray(parsed) ? parsed.length : 0);
    } catch {
      return total;
    }
  }, 0);
  const readingPages = pagesFromLessons || course.readingPages || 0;

  const courseImage = `${SITE_URL}/og/course/${course.slug}`;
  const free = !isPaidCourse(course);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.titleAr,
    description: course.summaryAr ?? course.descriptionAr?.slice(0, 300) ?? "",
    inLanguage: course.language,
    url: `${SITE_URL}/courses/${course.slug}`,
    image: courseImage,
    isAccessibleForFree: free,
    offers: {
      "@type": "Offer",
      price: free ? 0 : (course.priceCents ?? 0) / 100,
      priceCurrency: "EGP",
      category: free ? "free" : "paid",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/courses/${course.slug}`,
    },
    provider: {
      "@type": "Organization",
      name: "BODA SOFTWARE SOLUTIONS",
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
    },
    ...(course.category ? { about: course.category.nameAr } : {}),
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      ...(hasVideoTime ? { courseWorkload: `PT${Math.max(1, durationMinutes)}M` } : {}),
    },
  };

  return (
    <div className="pb-16 md:pb-0">
      <script type="application/ld+json" nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="tech-bg relative border-b border-white/5">
        <div className="pointer-events-none absolute inset-0 bg-brand-radial opacity-70" />
        <div className="container-boda relative py-8 sm:py-12">
          <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-silver/45">
            <Link href="/" className="hover:text-white">
              {pick(locale, "الرئيسية", "Home")}
            </Link>
            <span>/</span>
            <Link href="/courses" className="hover:text-white">
              {pick(locale, "الكورسات", "Courses")}
            </Link>
            {course.category ? (
              <>
                <span>/</span>
                <Link href={`/courses?category=${course.category.slug}`} className="hover:text-white">
                  {pick(locale, course.category.nameAr, course.category.nameEn)}
                </Link>
              </>
            ) : null}
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {course.category ? (
                  <Badge tone="sky">{pick(locale, course.category.nameAr, course.category.nameEn)}</Badge>
                ) : null}
                <Badge tone="blue">{levelLabel(course.level, locale)}</Badge>
                {!course.isPublished ? (
                  <Badge tone="red">{pick(locale, "غير منشور", "Unpublished")}</Badge>
                ) : null}
              </div>

              <h1 className="text-2xl leading-tight sm:text-4xl">
                {pick(locale, course.titleAr, course.titleEn)}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-8 text-silver/70 sm:text-base">
                {pick(locale, course.summaryAr ?? "", course.summaryEn ?? "")}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-silver/60">
                <span className="flex items-center gap-1.5">
                  <span className="text-sky">●</span>
                  {pick(locale, "المدرب", "Instructor")}: {course.instructorName}
                </span>
                <span>
                  {lessons.length} {pick(locale, "درس", "lessons")}
                </span>
                {hasVideoTime ? (
                  <span>{formatDurationLabel(durationMinutes, locale)}</span>
                ) : readingPages > 0 ? (
                  <span>
                    {readingPages} {pick(locale, "صفحة قراءة", "reading pages")}
                  </span>
                ) : null}
                <span>{course.language === "ar" ? pick(locale, "العربية", "Arabic") : "English"}</span>
                {course._count.enrollments >= 10 ? (
                  <span>
                    {course._count.enrollments} {pick(locale, "طالب", "students")}
                  </span>
                ) : null}
              </div>

              {hasAccess && progress ? (
                <div className="mt-6 max-w-md">
                  <div className="mb-2 flex items-center justify-between text-xs text-silver/65">
                    <span>{pick(locale, "تقدمك في الكورس", "Your progress")}</span>
                    <span className="font-semibold text-white">
                      {progress.completed}/{progress.total} · {progress.percent}%
                    </span>
                  </div>
                  <ProgressBar value={progress.percent} />
                </div>
              ) : null}
            </div>

            <div className="order-first lg:order-none">
              <div className="overflow-hidden rounded-2xl border border-white/10 shadow-glow">
                <div className="aspect-video">
                  <CoverImage
                    coverKey={course.coverKey}
                    title={pick(locale, course.titleAr, course.titleEn)}
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-boda grid gap-8 py-10 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-8">
          <Card className="p-6">
            <h2 className="mb-3 text-lg">{pick(locale, "عن الكورس", "About this course")}</h2>
            <p className="prose-boda">{pick(locale, course.descriptionAr ?? "", course.descriptionEn ?? "")}</p>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
              <h2 className="text-lg">{pick(locale, "محتوى الكورس", "Course content")}</h2>
              <span className="text-xs text-silver/50">
                {course.sections.length} {pick(locale, "قسم", "sections")} · {lessons.length}{" "}
                {pick(locale, "درس", "lessons")}
              </span>
            </div>
            {course.sections.length === 0 ? (
              <p className="px-5 py-6 text-sm text-silver/50">
                {pick(locale, "لم تُضف دروس لهذا الكورس بعد.", "No lessons have been added yet.")}
              </p>
            ) : (
              <div className="divide-y divide-white/5">
                {course.sections.map((section, index) => (
                  <details key={section.id} open={index === 0} className="group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 transition hover:bg-white/[0.03]">
                      <div className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-electric/15 text-[11px] font-bold text-electric-400">
                          {index + 1}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {pick(locale, section.titleAr, section.titleEn)}
                        </span>
                      </div>
                      <span className="text-xs text-silver/45">
                        {section.lessons.length} {pick(locale, "درس", "lessons")}
                      </span>
                    </summary>
                    <ul className="space-y-1 px-3 pb-3">
                      {section.lessons.map((lesson) => {
                        const accessible = hasAccess || lesson.isPreview;
                        const inner = (
                          <>
                            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white/5 text-[10px] text-silver/50">
                              {accessible ? (lesson.kind === "READING" ? "▤" : "▶") : "🔒"}
                            </span>
                            <span className="flex-1 truncate text-sm text-silver/75">
                              {pick(locale, lesson.titleAr, lesson.titleEn)}
                            </span>
                            {lesson.isPreview && !hasAccess ? (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                {pick(locale, "معاينة", "Preview")}
                              </span>
                            ) : null}
                            {lesson.kind === "READING" ? (
                              <span className="rounded-full bg-sky/15 px-2 py-0.5 text-[10px] font-semibold text-sky">
                                {pick(locale, "قراءة", "Reading")}
                              </span>
                            ) : lesson.durationSeconds > 0 ? (
                              <span className="font-mono text-[11px] text-silver/40">
                                {formatClock(lesson.durationSeconds)}
                              </span>
                            ) : null}
                          </>
                        );
                        return (
                          <li key={lesson.id}>
                            {accessible ? (
                              <Link
                                href={`/learn/${course.slug}/${lesson.id}`}
                                className="flex items-center gap-3 rounded-lg px-3 py-2 transition hover:bg-white/5"
                              >
                                {inner}
                              </Link>
                            ) : (
                              <div className="flex items-center gap-3 rounded-lg px-3 py-2 opacity-70">
                                {inner}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ))}
              </div>
            )}
          </Card>

          <div id="review" className="scroll-mt-24"><Card className="p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg">{pick(locale, "تقييمات الطلاب", "Student reviews")}</h2>
              {reviewCount ? (
                <span className="text-xs font-semibold text-amber-200">
                  ★ {reviewAverage} · {reviewCount} {pick(locale, "تقييم", "reviews")}
                </span>
              ) : null}
            </div>

            {approvedReviews.length ? (
              <ul className="mb-4 space-y-3">
                {approvedReviews.map((review) => (
                  <li key={review.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-white">{review.user.name.split(" ")[0]}</p>
                      <span className="text-[11px] text-amber-300">{"★".repeat(review.rating)}</span>
                    </div>
                    {review.body ? <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-silver/70">{review.body}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mb-4 text-sm text-silver/50">
                {pick(locale, "لسه مفيش تقييمات منشورة للكورس ده.", "No published reviews for this course yet.")}
              </p>
            )}

            {hasAccess ? (
              <ReviewForm
                courseSlug={course.slug}
                locale={locale}
                existing={ownReview ? { rating: ownReview.rating, body: ownReview.body, status: ownReview.status } : null}
                loggedIn={Boolean(user)}
                completed={Boolean(progress?.completed)}
              />
            ) : (
              <p className="text-sm text-silver/50">
                {pick(locale, "التقييم متاح للطلاب المشتركين في الكورس.", "Reviews are open to enrolled students.")}
              </p>
            )}
          </Card></div>

          <Card className="p-6">
            <h2 className="mb-3 text-lg">{pick(locale, "المدرب", "Instructor")}</h2>
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-electric/30 bg-electric/10 font-display text-lg font-bold text-electric-400">
                {course.instructorName.slice(0, 1)}
              </div>
              <div>
                <p className="font-semibold text-white">{course.instructorName}</p>
                {course.instructorTitle && course.instructorTitle.trim() !== course.instructorName.trim() ? (
                  <p className="text-xs text-sky">{course.instructorTitle}</p>
                ) : null}
                {course.instructorBio ? (
                  <p className="mt-2 text-sm leading-7 text-silver/60">{course.instructorBio}</p>
                ) : null}
              </div>
            </div>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:overscroll-contain lg:pe-1">
          <Card className="p-6">
            <p className="text-xs font-semibold text-silver/50">{pick(locale, "الاشتراك", "Enrolment")}</p>
            <p className="mt-1 font-display text-2xl font-bold text-white">
              {priceLabel(course, locale)}
            </p>

            <div className="mt-5">
              {hasAccess && resumeTarget ? (
                <Link href={`/learn/${course.slug}/${resumeTarget.id}`} className="btn-primary w-full py-3.5">
                  {progress?.completed
                    ? pick(locale, "متابعة الكورس", "Continue course")
                    : progress && progress.percent > 0
                      ? pick(locale, "أكمل من حيث توقفت", "Resume where you stopped")
                      : pick(locale, "ابدأ الكورس", "Start course")}
                </Link>
              ) : isPaidCourse(course) ? (
                pendingRequest?.status === "PENDING" ? (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4">
                    <p className="text-sm font-semibold text-amber-100">
                      {pick(locale, "طلبك تحت المراجعة", "Your request is under review")}
                    </p>
                    <p className="mt-1 text-xs leading-6 text-amber-100/75">
                      {pick(
                        locale,
                        "هنفتحلك الكورس بعد ما نتأكد من التحويل. مفيش فتح تلقائي.",
                        "We will unlock the course once we confirm the transfer. Nothing opens automatically."
                      )}
                    </p>
                    <Link
                      href={`/courses/${course.slug}/buy`}
                      className="mt-3 inline-block text-xs font-semibold text-amber-100 underline decoration-amber-300/40"
                    >
                      {pick(locale, "عرض تفاصيل الدفع", "See payment details")}
                    </Link>
                  </div>
                ) : !user ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/[0.08] p-4">
                      <p className="text-xs font-semibold text-amber-100/80">
                        {pick(locale, "الدفع تحويل على المحفظة، والفتح بإيدنا بعد التأكد من التحويل.", "Payment is a wallet transfer; we unlock the course by hand once we confirm it.")}
                      </p>
                      <ul className="mt-3 space-y-2 text-sm text-amber-50">
                        <li className="flex items-center justify-between gap-3">
                          <span className="text-xs text-amber-100/70">{pick(locale, "المبلغ", "Amount")}</span>
                          <span className="font-display text-lg font-bold">{priceLabel(course, locale)}</span>
                        </li>
                        <li className="flex items-center justify-between gap-3">
                          <span className="text-xs text-amber-100/70">{pick(locale, "رقم المحفظة", "Wallet number")}</span>
                          <a href={`tel:${payWalletOf(course)}`} dir="ltr" className="font-mono text-sm font-semibold text-white underline decoration-amber-300/40">
                            {payWalletOf(course)}
                          </a>
                        </li>
                        <li className="flex items-center justify-between gap-3">
                          <span className="text-xs text-amber-100/70">{pick(locale, "ابعت الإيصال على تليجرام", "Send the receipt on Telegram")}</span>
                          <a
                            href={`https://t.me/${payTelegramOf(course).replace(/^@/, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            dir="ltr"
                            className="font-mono text-sm font-semibold text-sky underline decoration-sky/40"
                          >
                            {payTelegramOf(course)}
                          </a>
                        </li>
                      </ul>
                    </div>
                    <Link href={`/signup?next=${encodeURIComponent(`/courses/${course.slug}/buy`)}`} className="btn-primary w-full py-3.5">
                      {pick(locale, `سجّل واشترِ — ${priceLabel(course, locale)}`, `Sign up and buy — ${priceLabel(course, locale)}`)}
                    </Link>
                    <p className="text-center text-[11px] leading-5 text-silver/45">
                      {pick(locale, "بعد التسجيل تفتح صفحة الدفع وتكتب رقم التحويل، وإحنا بنفتح الكورس بعد المراجعة.", "After signing up the payment page opens, you enter the transfer reference, and we unlock after review.")}
                    </p>
                  </div>
                ) : (
                  <Link href={`/courses/${course.slug}/buy`} className="btn-primary w-full py-3.5">
                    {pick(
                      locale,
                      `اشتري الكورس — ${priceLabel(course, locale)}`,
                      `Buy this course — ${priceLabel(course, locale)}`
                    )}
                  </Link>
                )
              ) : (
                <EnrollButton
                  courseId={course.id}
                  courseSlug={course.slug}
                  locale={locale}
                  enrolled={Boolean(enrollment)}
                  loggedIn={Boolean(user)}
                />
              )}
            </div>

            <div className="mt-3">
              <SaveButton courseId={course.id} saved={isSaved} loggedIn={Boolean(user)} locale={locale} />
            </div>

            <ul className="mt-6 space-y-3 text-sm text-silver/65">
              <li className="flex items-center gap-2">
                <span className="text-sky">✓</span>
                {lessons.length} {pick(locale, "درس", "lessons")}
              </li>
              {hasVideoTime ? (
                <li className="flex items-center gap-2">
                  <span className="text-sky">✓</span>
                  {formatDurationLabel(durationMinutes, locale)} {pick(locale, "من المحتوى", "of content")}
                </li>
              ) : readingPages > 0 ? (
                <li className="flex items-center gap-2">
                  <span className="text-sky">✓</span>
                  {readingPages} {pick(locale, "صفحة قراءة", "reading pages")}
                </li>
              ) : null}
              <li className="flex items-center gap-2">
                <span className="text-sky">✓</span>
                {pick(locale, "متابعة تقدم تلقائية", "Automatic progress tracking")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-sky">✓</span>
                {course.certificateEnabled
                  ? pick(locale, "شهادة إتمام عند إكمال الكورس", "Certificate on completion")
                  : pick(locale, "بدون شهادة لهذا الكورس", "No certificate for this course")}
              </li>
            </ul>

            {course.quizzes.length && hasAccess ? (
              <Link
                href={`/learn/${course.slug}/quiz/${course.quizzes[0].id}`}
                className="btn-ghost mt-4 w-full border-sky/40 text-sky hover:bg-sky/10"
              >
                {pick(locale, "ابدأ اختبار الكورس", "Take the course quiz")}
              </Link>
            ) : null}

            {course.quizzes.length ? (
              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-silver/60">
                {pick(locale, "يحتوي الكورس على اختبار", "This course includes a quiz")}:{" "}
                <span className="text-white">
                  {pick(locale, course.quizzes[0].titleAr, course.quizzes[0].titleEn)}
                </span>
              </div>
            ) : null}
          </Card>

          <p className="mt-4 px-2 text-center text-[11px] leading-6 text-silver/40">
            {pick(
              locale,
              "بالاشتراك أنت توافق على استخدام المحتوى للتعلم الشخصي فقط.",
              "By enrolling you agree to use the content for personal learning only."
            )}
          </p>
        </aside>
      </div>

      {/* Phone buy bar: the price and the action are always one tap away. */}
      <div className="fixed inset-x-0 bottom-14 z-40 border-t border-white/10 bg-ink-900/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] text-silver/50">{pick(locale, "السعر", "Price")}</p>
            <p className="font-display text-base font-bold text-white">{priceLabel(course, locale)}</p>
          </div>
          {hasAccess && resumeTarget ? (
            <Link href={`/learn/${course.slug}/${resumeTarget.id}`} className="btn-primary btn-sm">
              {progress?.completed
                ? pick(locale, "متابعة الكورس", "Continue")
                : progress && progress.percent > 0
                  ? pick(locale, "أكمل", "Resume")
                  : pick(locale, "ابدأ الكورس", "Start")}
            </Link>
          ) : isPaidCourse(course) ? (
            <Link
              href={user ? `/courses/${course.slug}/buy` : `/signup?next=${encodeURIComponent(`/courses/${course.slug}/buy`)}`}
              className="btn-primary btn-sm"
            >
              {user ? pick(locale, "اشتري الكورس", "Buy course") : pick(locale, "سجّل واشترِ", "Sign up and buy")}
            </Link>
          ) : (
            <EnrollButton
              courseId={course.id}
              courseSlug={course.slug}
              locale={locale}
              enrolled={Boolean(enrollment)}
              loggedIn={Boolean(user)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
