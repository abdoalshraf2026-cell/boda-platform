import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clampText, isEmail } from "@/lib/utils";
import { sendToTelegram } from "@/lib/telegram";
import { clientIp, hit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (hit(`contact:ip:${clientIp(request)}`, 5, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  // Honeypot: real people never fill this hidden field.
  if (clampText(payload.website, 100)) {
    return NextResponse.json({ ok: true, delivered: false });
  }

  const name = clampText(payload.name, 120);
  const email = clampText(payload.email, 160).toLowerCase();
  const subject = clampText(payload.subject, 200);
  const body = clampText(payload.body, 4000);

  if (name.length < 2) return NextResponse.json({ ok: false, error: "name_invalid" }, { status: 400 });
  if (!isEmail(email)) return NextResponse.json({ ok: false, error: "email_invalid" }, { status: 400 });
  if (subject.length < 3) return NextResponse.json({ ok: false, error: "subject_invalid" }, { status: 400 });
  if (body.length < 10) return NextResponse.json({ ok: false, error: "body_short" }, { status: 400 });

  const recent = await prisma.contactMessage.count({
    where: { email, createdAt: { gte: new Date(Date.now() - 10 * 60 * 1000) } },
  });
  if (recent >= 3) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const message = await prisma.contactMessage.create({ data: { name, email, subject, body } });

  const delivered = await sendToTelegram(
    `BODA · رسالة جديدة من نموذج التواصل\n\nالاسم: ${name}\nالبريد: ${email}\nالموضوع: ${subject}\n\n${body}\n\n#${message.id}`
  );

  return NextResponse.json({ ok: true, delivered, id: message.id });
}
