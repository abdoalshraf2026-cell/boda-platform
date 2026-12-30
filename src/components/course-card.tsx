import Link from "next/link";
import { Badge, ProgressBar } from "@/components/ui";
import { formatDurationLabel, pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { ProgressSummary } from "@/lib/courses";
import type { CSSProperties } from "react";
import { assetUrl } from "@/lib/assets";
import { isPaidCourse, priceLabel } from "@/lib/access";

export function CoverImage({
  coverKey,
  title,
  seed,
  index,
  fit = "cover",
  className,
  priority = false,
}: {
  coverKey?: string | null;
  title: string;
  seed?: string;
  index?: number;
  /** cover crops to fill the frame; contain keeps a poster whole on its colour field. */
  fit?: "cover" | "contain";
  className?: string;
  priority?: boolean;
}) {
  // Colour field values, shared by the "no artwork" case and the contain case.
  const source = seed || title;
  let hash = 2166136261;
  for (let cursor = 0; cursor < source.length; cursor += 1) {
    hash ^= source.charCodeAt(cursor);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  // A list gets one distinct hue per position; a one-off falls back to its title.
  const hue = 192 + (typeof index === "number" ? (index * 43) % 112 : hash % 112); // 192 cyan .. 304 violet
  const hue2 = (hue + 18) % 360;
  const fieldStyle = {
    "--cover-a": `hsl(${hue} 82% 34%)`,
    "--cover-b": `hsl(${hue2} 72% 15%)`,
    "--cover-glow": `hsl(${hue} 90% 55% / 0.45)`,
  } as CSSProperties;

  if (coverKey && fit === "contain") {
    // A poster that carries its own title is never cropped: it sits whole on
    // the path's colour field, which fills the rest of the frame.
    return (
      <div className="cover-fallback relative h-full w-full overflow-hidden" style={fieldStyle}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(coverKey)}
          alt={title}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="relative h-full w-full object-contain"
        />
      </div>
    );
  }

  if (coverKey) {
    // Never crop a cover: the image sits inside the frame at its own aspect
    // ratio, with a blurred copy of itself filling the rest of the box.
    return (
      <div className={cn("relative h-full w-full overflow-hidden bg-ink-900", className)}>
        {/* One frame for every cover: same ratio, same crop, same radius. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(coverKey)}
          alt={title}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  // No artwork: a colour field of its own per title, kept inside the brand's
  // blue-to-violet family so a catalogue of them still reads as one library.
  return (
    <div
      className="cover-fallback relative h-full w-full overflow-hidden"
      style={fieldStyle}
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-grid-faint bg-[size:26px_26px] opacity-25" />
      <div className="cover-fallback-sheen absolute inset-0" />
    </div>
  );
}

const LEVEL_LABEL: Record<string, { ar: string; en: string }> = {
  BEGINNER: { ar: "مبتدئ", en: "Beginner" },
  INTERMEDIATE: { ar: "متوسط", en: "Intermediate" },
  ADVANCED: { ar: "متقدم", en: "Advanced" },
};

export function levelLabel(level: string, locale: Locale): string {
  const entry = LEVEL_LABEL[level] ?? LEVEL_LABEL.BEGINNER;
  return pick(locale, entry.ar, entry.en);
}

export type CourseCardData = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string | null;
  summaryEn: string | null;
  level: string;
  coverKey: string | null;
  durationMinutes: number;
  readingPages?: number;
  priceCents: number;
  isDemo: boolean;
  category: { nameAr: string; nameEn: string } | null;
  _count: { lessons: number; enrollments: number };
};

export function CourseCard({
  course,
  locale,
  progress,
  cta,
}: {
  course: CourseCardData;
  locale: Locale;
  progress?: ProgressSummary | null;
  cta?: string;
}) {
  return (
    <article className="card card-hover card-glow group flex flex-col overflow-hidden">
      <Link href={`/courses/${course.slug}`} className="relative block aspect-video overflow-hidden">
        <CoverImage coverKey={course.coverKey} title={pick(locale, course.titleAr, course.titleEn)} seed={course.slug} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-ink-900/85 to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
          {course.category ? (
            <span className="rounded-full bg-ink-900/80 px-2.5 py-1 text-[11px] font-semibold text-sky backdrop-blur">
              {pick(locale, course.category.nameAr, course.category.nameEn)}
            </span>
          ) : (
            <span />
          )}
        </div>
        <span
          className={cn(
            "absolute bottom-3 end-3 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-lg",
            isPaidCourse(course) ? "bg-amber-400 text-ink-900" : "bg-emerald-500/90 text-white"
          )}
        >
          {priceLabel(course, locale)}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-base leading-7 text-white sm:text-lg">
          <Link href={`/courses/${course.slug}`} className="transition hover:text-sky">
            {pick(locale, course.titleAr, course.titleEn)}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-silver/60">
          {pick(locale, course.summaryAr ?? "", course.summaryEn ?? "")}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-silver/55">
          <Badge tone="blue">{levelLabel(course.level, locale)}</Badge>
          <span>
            {course._count.lessons} {pick(locale, "درس", "lessons")}
          </span>
          {course.durationMinutes > 0 ? (
            <>
              <span className="text-silver/25">•</span>
              <span>{formatDurationLabel(course.durationMinutes, locale)}</span>
            </>
          ) : (course.readingPages ?? 0) > 0 ? (
            <>
              <span className="text-silver/25">•</span>
              <span>{pick(locale, "قراءة", "Reading")}</span>
            </>
          ) : null}
        </div>

        {progress ? (
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-silver/60">
              <span>{pick(locale, "تقدمك", "Your progress")}</span>
              <span className="font-semibold text-white">{progress.percent}%</span>
            </div>
            <ProgressBar value={progress.percent} />
          </div>
        ) : null}

        <div className="mt-4 flex-1" />
        <Link
          href={`/courses/${course.slug}`}
          className="btn-ghost btn-sm mt-2 w-full border-electric/30 text-electric-400 hover:bg-electric/10"
        >
          {cta ?? pick(locale, "ابدأ الكورس", "Start course")}
        </Link>
      </div>
    </article>
  );
}
