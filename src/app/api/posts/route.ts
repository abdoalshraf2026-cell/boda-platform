import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const title = clampText(body.title, 160);
  const text = clampText(body.body, 8000);
  const kind = ["QUESTION", "PROJECT", "DISCUSSION"].includes(String(body.kind)) ? String(body.kind) : "QUESTION";
  if (title.length < 4) return NextResponse.json({ ok: false, error: "title_short" }, { status: 400 });
  if (text.length < 10) return NextResponse.json({ ok: false, error: "body_short" }, { status: 400 });

  const recent = await prisma.post.count({
    where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
  });
  if (recent >= 5) return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const post = await prisma.post.create({
    data: { userId: user.id, title, body: text, kind },
  });

  return NextResponse.json({ ok: true, post: { id: post.id } });
}
