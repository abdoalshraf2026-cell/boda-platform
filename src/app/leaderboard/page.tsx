import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import { Card } from "@/components/ui";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { leaderboard } from "@/lib/points";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  ...social("/leaderboard"),
  title: "لوحة الترتيب",
  description: "ترتيب المتعلمين على منصة BODA بالنقاط من أنشطة حقيقية: دروس مكتملة، اختبارات ناجحة ومشاريع منشورة.",
  alternates: { canonical: "/leaderboard" },
};

export default async function LeaderboardPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();
  const rows = await leaderboard(20);

  return (
    <div className="container-boda max-w-2xl py-8 sm:py-12">
      <h1 className="text-2xl">{pick(locale, "لوحة الترتيب", "Leaderboard")}</h1>
      <p className="mt-1 mb-6 text-xs text-silver/50">
        {pick(locale, "ترتيب المتعلمين بالنقاط من أنشطة حقيقية على المنصة.", "Learners ranked by points from real activity.")}
      </p>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <p className="px-5 py-6 text-sm text-silver/50">
            {pick(locale, "لسه مفيش نقاط لأي حد.", "Nobody has points yet.")}
          </p>
        ) : (
          <ul className="divide-y divide-white/5">
            {rows.map((row) => (
              <li
                key={row.userId}
                className={`flex items-center justify-between px-5 py-3 ${user?.id === row.userId ? "bg-electric/10" : ""}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-center text-sm font-bold text-silver/50">{row.rank}</span>
                  <span className="text-sm text-white">
                    {row.name}
                    {user?.id === row.userId ? (
                      <span className="ms-2 text-[10px] text-electric-400">{pick(locale, "(أنت)", "(you)")}</span>
                    ) : null}
                  </span>
                </div>
                <span className="text-sm font-semibold text-emerald-300">{row.points}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
