import Link from "next/link";
import { Badge, Card, ProgressBar } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { badgesFor, learnerStats, levelFor } from "@/lib/points";
import { prisma } from "@/lib/db";

export default async function AchievementsPage() {
  const user = await requireUser("/achievements");
  const locale = await getLocale();

  const [stats, recent] = await Promise.all([
    learnerStats(user.id),
    prisma.pointEvent.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  const level = levelFor(stats.points);
  const badges = badgesFor(stats);
  const earned = badges.filter((badge) => badge.earned).length;

  return (
    <div className="container-boda py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl">{pick(locale, "إنجازاتي", "My achievements")}</h1>
          <p className="mt-1 text-xs text-silver/50">
            {pick(locale, "نقاطك بتزيد لما تخلص دروس وكورسات وتنجح في اختبارات.", "Points grow as you finish lessons, courses and quizzes.")}
          </p>
        </div>
        <Link href="/leaderboard" className="btn-ghost btn-sm">
          {pick(locale, "لوحة الترتيب", "Leaderboard")}
        </Link>
      </div>

      <Card className="mb-5 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] text-silver/45">{pick(locale, "نقاطي", "My points")}</p>
            <p className="font-display text-4xl font-bold text-white">{stats.points}</p>
          </div>
          <div className="text-end">
            <Badge tone="blue">
              {pick(locale, `المستوى ${level.index}: ${level.label.ar}`, `Level ${level.index}: ${level.label.en}`)}
            </Badge>
            {level.nextAt ? (
              <p className="mt-2 text-[11px] text-silver/50">
                {pick(locale, `فاضل ${level.toNext} نقطة للمستوى الجاي`, `${level.toNext} points to the next level`)}
              </p>
            ) : null}
          </div>
        </div>
        {level.nextAt ? (
          <div className="mt-4">
            <ProgressBar value={Math.min(100, Math.round((stats.points / level.nextAt) * 100))} />
          </div>
        ) : null}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: pick(locale, "دروس مكتملة", "Lessons done"), value: stats.lessons },
            { label: pick(locale, "كورسات مكتملة", "Courses done"), value: stats.courses },
            { label: pick(locale, "اختبارات ناجحة", "Quizzes passed"), value: stats.quizzes },
            { label: pick(locale, "شارات", "Badges"), value: `${earned}/${badges.length}` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-[10px] text-silver/45">{item.label}</p>
              <p className="mt-1 text-lg font-bold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mb-5 p-5">
        <h2 className="mb-4 text-base">{pick(locale, "الشارات", "Badges")}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {badges.map((badge) => (
            <li
              key={badge.key}
              className={`rounded-xl border p-3 text-center ${
                badge.earned ? "border-electric/40 bg-electric/10" : "border-white/10 bg-white/[0.02] opacity-60"
              }`}
            >
              <div className="text-2xl">{badge.earned ? "🏅" : "🔒"}</div>
              <p className="mt-1 text-xs font-semibold text-white">{pick(locale, badge.ar, badge.en)}</p>
              <p className="text-[10px] text-silver/45">{badge.hint}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-base">{pick(locale, "آخر نقاط", "Recent points")}</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-silver/50">
            {pick(locale, "لسه مفيش نقاط. خلّص أول درس وهتلاقي هنا.", "No points yet. Finish your first lesson.")}
          </p>
        ) : (
          <ul className="divide-y divide-white/5">
            {recent.map((event) => (
              <li key={event.id} className="flex items-center justify-between py-2 text-xs">
                <span className="text-silver/70">
                  {event.type === "LESSON"
                    ? pick(locale, "درس مكتمل", "Lesson completed")
                    : event.type === "COURSE"
                      ? pick(locale, "كورس مكتمل", "Course completed")
                      : pick(locale, "اختبار ناجح", "Quiz passed")}
                </span>
                <span className="font-semibold text-emerald-300">+{event.points}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
