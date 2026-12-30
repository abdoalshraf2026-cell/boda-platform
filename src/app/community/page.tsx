import type { Metadata } from "next";
import { social } from "@/lib/site-url";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card, EmptyState, SectionHeading } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { PostForm } from "@/components/community-forms";

export const metadata: Metadata = {
  ...social("/community"),
  alternates: { canonical: "/community" },
  title: "مجتمع المبرمجين",
  description: "اسأل، ناقش، وشارك مشاريعك مع باقي الطلاب في مجتمع BODA للمبرمجين.",
};

const KIND: Record<string, { ar: string; en: string; tone: string }> = {
  QUESTION: { ar: "سؤال", en: "Question", tone: "blue" },
  PROJECT: { ar: "مشروع", en: "Project", tone: "sky" },
  DISCUSSION: { ar: "نقاش", en: "Discussion", tone: "neutral" },
};

export default async function CommunityPage() {
  const locale = await getLocale();
  const user = await getCurrentUser();

  const posts = await prisma.post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
    take: 50,
    include: {
      user: { select: { name: true } },
      _count: { select: { comments: { where: { status: "PUBLISHED" } } } },
    },
  });

  return (
    <div className="container-boda py-10 sm:py-14">
      <SectionHeading
        eyebrow={pick(locale, "المجتمع", "Community")}
        title={pick(locale, "مجتمع المبرمجين", "Programmers community")}
        text={pick(
          locale,
          "اسأل عن أي شيء، ناقش المشاكل، وشارك مشاريعك مع الطلاب الآخرين.",
          "Ask anything, discuss problems and share your projects with other students."
        )}
        action={<PostForm locale={locale} loggedIn={Boolean(user)} />}
      />

      {posts.length === 0 ? (
        <EmptyState
          title={pick(locale, "المجتمع هادئ الآن", "The community is quiet")}
          text={pick(locale, "كن أول من يطرح سؤالاً أو يشارك مشروعاً.", "Be the first to ask a question or share a project.")}
        />
      ) : (
        <div className="space-y-3">
          {posts.map((post) => {
            const kind = KIND[post.kind] ?? KIND.QUESTION;
            return (
              <Card key={post.id} className="card-hover p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  {post.pinned ? <Badge tone="amber">{pick(locale, "مثبت", "Pinned")}</Badge> : null}
                  <Badge tone={kind.tone}>{pick(locale, kind.ar, kind.en)}</Badge>
                  <span className="text-[11px] text-silver/40">
                    {post.user.name} · {formatDate(post.createdAt, locale)}
                  </span>
                </div>
                <h2 className="mt-2 text-base">
                  <Link href={`/community/${post.id}`} className="transition hover:text-sky">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-1 line-clamp-2 text-sm leading-6 text-silver/55">{post.body}</p>
                <p className="mt-2 text-[11px] text-silver/40">
                  {post._count.comments} {pick(locale, "رد", "replies")}
                </p>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
