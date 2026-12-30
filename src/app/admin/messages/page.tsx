import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { getLocale } from "@/lib/locale";
import { formatDate, pick } from "@/lib/i18n";
import { Badge, Card, EmptyState } from "@/components/ui";
import { MessageActions } from "@/components/admin/message-actions";
import { telegramConfigured } from "@/lib/telegram";

export default async function AdminMessagesPage() {
  await requireAdmin("/admin/messages");
  const locale = await getLocale();

  const [messages, openCount] = await Promise.all([
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.contactMessage.count({ where: { handled: false } }),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg">{pick(locale, "رسائل التواصل", "Contact messages")}</h2>
        <p className="text-xs text-silver/50">
          {messages.length} {pick(locale, "رسالة", "messages")} · {openCount}{" "}
          {pick(locale, "غير معالجة", "unhandled")}
        </p>
        <p className="mt-2 text-[11px] text-silver/40">
          {telegramConfigured()
            ? pick(locale, "إشعارات تيليجرام مفعّلة: الرسائل تُرسل أيضاً إلى المحادثة.", "Telegram delivery is on: messages are also sent to the chat.")
            : pick(
                locale,
                "تيليجرام غير مضبوط بعد: الرسائل تُحفظ هنا فقط. أضف TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في .env لتشغيل الإرسال.",
                "Telegram is not configured: messages are stored here only. Add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID to .env to switch delivery on."
              )}
        </p>
      </div>

      {messages.length === 0 ? (
        <EmptyState
          title={pick(locale, "لا رسائل بعد", "No messages yet")}
          text={pick(locale, "رسائل نموذج التواصل في الموقع تظهر هنا.", "Messages from the site contact form appear here.")}
        />
      ) : (
        <div className="space-y-3">
          {messages.map((message) => (
            <Card key={message.id} className={message.handled ? "p-4 opacity-70" : "p-4"}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{message.subject}</p>
                    {message.handled ? (
                      <Badge tone="green">{pick(locale, "تم الرد", "Handled")}</Badge>
                    ) : (
                      <Badge tone="amber">{pick(locale, "جديدة", "New")}</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-silver/45">
                    {message.name} ·{" "}
                    <a href={`mailto:${message.email}`} className="text-sky hover:text-white" dir="ltr">
                      {message.email}
                    </a>{" "}
                    · {formatDate(message.createdAt, locale)}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-7 text-silver/70">{message.body}</p>
                </div>
                <MessageActions messageId={message.id} handled={message.handled} locale={locale} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
