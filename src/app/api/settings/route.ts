import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";

export async function PATCH(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (typeof body.notifyOnReply === "boolean") data.notifyOnReply = body.notifyOnReply;
  if (typeof body.notifyOnNewContent === "boolean") data.notifyOnNewContent = body.notifyOnNewContent;
  if (body.locale === "ar" || body.locale === "en") data.locale = body.locale;
  if (!Object.keys(data).length) return NextResponse.json({ ok: false, error: "nothing_to_update" }, { status: 400 });

  await prisma.profile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  });

  return NextResponse.json({ ok: true });
}
