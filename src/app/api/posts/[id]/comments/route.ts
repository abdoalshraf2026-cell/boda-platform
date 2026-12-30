import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";
import { notifyReply } from "@/lib/notify";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const text = clampText(body.body, 4000);
  if (text.length < 2) return NextResponse.json({ ok: false, error: "body_short" }, { status: 400 });

  const post = await prisma.post.findUnique({ where: { id }, select: { id: true, userId: true, status: true, title: true } });
  if (!post || post.status !== "PUBLISHED") {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }

  const comment = await prisma.comment.create({ data: { postId: id, userId: user.id, body: text } });

  if (post.userId !== user.id) {
    await notifyReply(post.userId, {
      type: "REPLY",
      titleAr: "رد جديد على سؤالك",
      titleEn: "New reply to your post",
      bodyAr: `${user.name} رد على: ${post.title}`,
      bodyEn: `${user.name} replied to: ${post.title}`,
      href: `/community/${post.id}`,
    });
  }

  return NextResponse.json({ ok: true, comment: { id: comment.id } });
}
