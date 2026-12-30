import { NextResponse } from "next/server";
import { randomBytes, createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { mailerConfigured, sendMail } from "@/lib/mailer";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  const record = await prisma.user.findUnique({ where: { id: user.id }, select: { emailVerifiedAt: true } });
  if (record?.emailVerifiedAt) return NextResponse.json({ ok: true, alreadyVerified: true });

  const token = randomBytes(32).toString("base64url");
  await prisma.emailToken.create({
    data: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
      userId: user.id,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  const link = `${origin}/verify/${token}`;
  const result = await sendMail({
    to: user.email,
    subject: "أكد بريدك على منصة BODA",
    html: `<div dir="rtl" style="font-family:system-ui;line-height:1.9"><p>أهلاً ${user.name},</p><p>اضغط الرابط ده لتأكيد بريدك على منصة BODA:</p><p><a href="${link}">${link}</a></p><p>الرابط صالح 24 ساعة.</p></div>`,
    text: `أكد بريدك: ${link}`,
  });

  return NextResponse.json({
    ok: true,
    sent: result.sent,
    reason: result.reason ?? null,
    configured: mailerConfigured(),
  });
}
