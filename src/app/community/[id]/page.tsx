import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate, pick } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { Badge, Card } from "@/components/ui";
import { getCurrentUser } from "@/lib/session";
import { CommentForm, ReportButton } from "@/components/community-forms";

export const metadata: Metadata = { title: "موضوع", robots: { index: false } };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const locale = await getLocale();
  const user = await getCurrentUser();

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, role: true } },
      comments: {
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "asc" },
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!post || (post.status !== "PUBLISHED" && user?.role !== "ADMIN")) notFound();

  return (
    <div className="container-boda max-w-3xl py-10">
      <nav className="mb-4 flex items-center gap-2 text-xs text-silver/45">
        <Link href="/community" className="hover:text-white">
          {pick(locale, "المجتمع", "Community")}
        </Link>
        <span>/</span>
        <span className="text-silver/70">{post.title}</span>
      </nav>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{post.kind}</Badge>
          {post.status === "HIDDEN" ? <Badge tone="red">{pick(locale, "مخفي", "Hidden")}</Badge> : null}
          <span className="text-[11px] text-silver/40">
            {post.user.name} · {formatDate(post.createdAt, locale)}
          </span>
        </div>
        <h1 className="mt-3 text-xl sm:text-2xl">{post.title}</h1>
        <p className="prose-boda mt-3">{post.body}</p>
        <div className="mt-4 border-t border-white/5 pt-3">
          <ReportButton postId={post.id} locale={locale} />
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-lg">
        {pick(locale, "الردود", "Replies")} ({post.comments.length})
      </h2>
      <div className="space-y-3">
        {post.comments.map((comment) => (
          <Card key={comment.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">{comment.user.name}</p>
              <span className="text-[10px] text-silver/35">{formatDate(comment.createdAt, locale)}</span>
            </div>
            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-silver/70">{comment.body}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-5 p-4">
        <CommentForm postId={post.id} locale={locale} loggedIn={Boolean(user)} />
      </Card>
    </div>
  );
}
