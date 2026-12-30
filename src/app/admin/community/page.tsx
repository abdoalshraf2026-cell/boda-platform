import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState } from "@/components/ui";
import { PostModeration, ResolveReport } from "@/components/admin/moderation";

export default async function AdminCommunityPage() {
  await requireAdmin("/admin/community");
  const locale = await getLocale();

  const [posts, reports] = await Promise.all([
    prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: { user: { select: { name: true } }, _count: { select: { comments: true, reports: true } } },
    }),
    prisma.report.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "desc" },
      include: { post: { select: { id: true, title: true } }, reporter: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg">{pick(locale, "إدارة المجتمع", "Community moderation")}</h2>
        <p className="text-xs text-silver/50">
          {posts.length} {pick(locale, "منشور", "posts")} · {reports.length} {pick(locale, "بلاغ مفتوح", "open reports")}
        </p>
      </div>

      {reports.length ? (
        <Card className="border-amber-500/30 bg-amber-500/[0.05] p-4">
          <h3 className="mb-3 text-sm font-bold text-amber-100">{pick(locale, "بلاغات مفتوحة", "Open reports")}</h3>
          <div className="space-y-2">
            {reports.map((report) => (
              <div key={report.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm text-white">
                    {report.post ? (
                      <Link href={`/community/${report.post.id}`} className="hover:text-sky">
                        {report.post.title}
                      </Link>
                    ) : (
                      pick(locale, "محتوى محذوف", "Deleted content")
                    )}
                  </p>
                  <p className="text-[11px] text-silver/50">
                    {report.reason} · {report.reporter.name} · {formatDate(report.createdAt, locale)}
                  </p>
                </div>
                <ResolveReport reportId={report.id} locale={locale} />
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState title={pick(locale, "لا منشورات", "No posts")} text={pick(locale, "لم ينشر الطلاب شيئاً بعد.", "Students have not posted yet.")} />
      ) : (
        <div className="space-y-2">
          {posts.map((post) => (
            <Card key={post.id} className="p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/community/${post.id}`} className="truncate text-sm font-semibold text-white hover:text-sky">
                      {post.title}
                    </Link>
                    {post.status === "HIDDEN" ? <Badge tone="red">{pick(locale, "مخفي", "Hidden")}</Badge> : null}
                    {post.pinned ? <Badge tone="amber">{pick(locale, "مثبت", "Pinned")}</Badge> : null}
                    {post._count.reports ? <Badge tone="amber">{post._count.reports} {pick(locale, "بلاغ", "reports")}</Badge> : null}
                  </div>
                  <p className="mt-1 text-[11px] text-silver/45">
                    {post.user.name} · {formatDate(post.createdAt, locale)} · {post._count.comments}{" "}
                    {pick(locale, "رد", "replies")}
                  </p>
                </div>
                <PostModeration postId={post.id} status={post.status} pinned={post.pinned} locale={locale} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
