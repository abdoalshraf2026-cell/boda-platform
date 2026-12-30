import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

export async function PATCH(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const name = clampText(body.name, 80);
  if (name.length < 2) return NextResponse.json({ ok: false, error: "name_invalid" }, { status: 400 });

  const avatarKey = clampText(body.avatarKey, 400);
  await prisma.user.update({
    where: { id: user.id },
    data: { name, ...(avatarKey ? { avatarKey } : {}) },
  });
  await prisma.profile.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      headline: clampText(body.headline, 120) || null,
      bio: clampText(body.bio, 1000) || null,
      phone: clampText(body.phone, 40) || null,
      telegram: clampText(body.telegram, 60) || null,
      country: clampText(body.country, 60) || null,
    },
    update: {
      headline: clampText(body.headline, 120) || null,
      bio: clampText(body.bio, 1000) || null,
      phone: clampText(body.phone, 40) || null,
      telegram: clampText(body.telegram, 60) || null,
      country: clampText(body.country, 60) || null,
    },
  });

  return NextResponse.json({ ok: true });
}
