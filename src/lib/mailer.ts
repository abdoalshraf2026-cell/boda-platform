import "server-only";

/**
 * Outbound mail. There is no provider key on this project yet, so with no
 * RESEND_API_KEY nothing is sent and the caller is told so plainly. The whole
 * verification flow is built and stays dark until a key exists.
 */
export type MailResult = { sent: boolean; reason?: string; id?: string };

export function mailerConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendMail(input: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM ?? "BODA <onboarding@resend.dev>";
  if (!key) {
    console.warn("[mailer] no RESEND_API_KEY set; message not sent", { to: input.to, subject: input.subject });
    return { sent: false, reason: "no_sender" };
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [input.to], subject: input.subject, html: input.html, text: input.text }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) return { sent: false, reason: String(data?.message ?? response.status) };
    return { sent: true, id: String(data?.id ?? "") };
  } catch (error) {
    return { sent: false, reason: error instanceof Error ? error.message : "send_failed" };
  }
}
