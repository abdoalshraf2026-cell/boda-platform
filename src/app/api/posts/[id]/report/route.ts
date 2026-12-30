import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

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

  const reason = clampText(body.reason, 500) || "غير محدد";
  const post = await prisma.post.findUnique({ where: { id }, select: { id: true } });
  if (!post) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  const existing = await prisma.report.findFirst({ where: { postId: id, reporterId: user.id, status: "OPEN" } });
  if (existing) return NextResponse.json({ ok: true, alreadyReported: true });

  await prisma.report.create({ data: { postId: id, reporterId: user.id, reason } });
  return NextResponse.json({ ok: true });
}
