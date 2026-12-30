import "server-only";
import { prisma } from "./db";

export type NotificationInput = {
  userId: string;
  type: string;
  titleAr: string;
  titleEn: string;
  bodyAr?: string | null;
  bodyEn?: string | null;
  href?: string | null;
};

export async function notifyUsers(entries: NotificationInput[]): Promise<number> {
  if (!entries.length) return 0;
  const result = await prisma.notification.createMany({
    data: entries.map((entry) => ({
      userId: entry.userId,
      type: entry.type,
      titleAr: entry.titleAr,
      titleEn: entry.titleEn,
      bodyAr: entry.bodyAr ?? null,
      bodyEn: entry.bodyEn ?? null,
      href: entry.href ?? null,
    })),
  });
  return result.count;
}

export async function notifyAllStudents(payload: Omit<NotificationInput, "userId">): Promise<number> {
  const users = await prisma.user.findMany({
    where: { role: "STUDENT", status: "ACTIVE" },
    select: { id: true, profile: { select: { notifyOnNewContent: true } } },
  });
  const targets = users.filter((user) => user.profile?.notifyOnNewContent !== false);
  return notifyUsers(targets.map((user) => ({ ...payload, userId: user.id })));
}

export async function notifyCourseStudents(
  courseId: string,
  payload: Omit<NotificationInput, "userId">
): Promise<number> {
  const enrollments = await prisma.enrollment.findMany({
    where: { courseId, status: { not: "CANCELLED" } },
    select: { userId: true, user: { select: { profile: { select: { notifyOnNewContent: true } } } } },
  });
  const targets = enrollments.filter((row) => row.user?.profile?.notifyOnNewContent !== false);
  return notifyUsers(targets.map((row) => ({ ...payload, userId: row.userId })));
}

export async function notifyReply(userId: string, payload: Omit<NotificationInput, "userId">) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, profile: { select: { notifyOnReply: true } } },
  });
  if (!user) return 0;
  if (user.profile?.notifyOnReply === false) return 0;
  return notifyUsers([{ ...payload, userId }]);
}
