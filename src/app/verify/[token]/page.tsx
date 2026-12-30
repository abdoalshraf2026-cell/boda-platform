import Link from "next/link";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { getLocale } from "@/lib/locale";
import { pick } from "@/lib/i18n";
import { Card } from "@/components/ui";

export default async function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const locale = await getLocale();

  const record = await prisma.emailToken.findUnique({
    where: { tokenHash: createHash("sha256").update(token).digest("hex") },
  });

  let state: "ok" | "used" | "expired" | "invalid" = "invalid";
  if (record) {
    if (record.usedAt) state = "used";
    else if (record.expiresAt.getTime() < Date.now()) state = "expired";
    else {
      await prisma.$transaction([
        prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
        prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
      ]);
      state = "ok";
    }
  }

  const messages = {
    ok: pick(locale, "تم تأكيد بريدك. شكراً!", "Your email is confirmed. Thank you!"),
    used: pick(locale, "الرابط ده مستخدم قبل كده.", "This link has already been used."),
    expired: pick(locale, "الرابط انتهت صلاحيته. اطلب واحد جديد من صفحتك.", "This link expired. Request a new one from your account."),
    invalid: pick(locale, "الرابط مش صحيح.", "This link is not valid."),
  };

  return (
    <div className="container-boda flex min-h-[60vh] items-center justify-center py-12">
      <Card className="w-full max-w-md p-6 text-center">
        <p className="text-4xl">{state === "ok" ? "✅" : "⚠️"}</p>
        <h1 className="mt-3 text-xl">{messages[state]}</h1>
        <Link href={state === "ok" ? "/dashboard" : "/settings"} className="btn-primary mt-6 w-full py-3">
          {state === "ok" ? pick(locale, "روح للوحتي", "Go to my dashboard") : pick(locale, "الإعدادات", "Settings")}
        </Link>
      </Card>
    </div>
  );
}
