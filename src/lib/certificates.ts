import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "./db";
import { notifyUsers } from "./notify";

function serialFor(): string {
  const year = new Date().getFullYear();
  const code = randomBytes(3).toString("hex").toUpperCase();
  return `BODA-${year}-${code}`;
}

export type CertificateRecord = Awaited<ReturnType<typeof getCertificateBySerial>>;

/**
 * Issues a certificate when the course is finished and, if the course has a
 * published quiz, when the student has passed it. Safe to call repeatedly.
 */
export async function maybeIssueCertificate(userId: string, courseId: string) {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { quizzes: { where: { isPublished: true } } },
  });
  if (!course || !course.certificateEnabled) return null;

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (!enrollment || enrollment.status !== "COMPLETED") return null;

  if (course.quizzes.length) {
    const passed = await prisma.quizResult.findFirst({
      where: { userId, quizId: { in: course.quizzes.map((quiz) => quiz.id) }, passed: true },
      select: { id: true },
    });
    if (!passed) return null;
  }

  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
  if (existing) return existing;

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  if (!user) return null;

  const best = course.quizzes.length
    ? await prisma.quizResult.findFirst({
        where: { userId, quizId: { in: course.quizzes.map((quiz) => quiz.id) }, passed: true },
        orderBy: { score: "desc" },
        select: { score: true, totalPoints: true },
      })
    : null;

  let serial = serialFor();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const clash = await prisma.certificate.findUnique({ where: { serial }, select: { id: true } });
    if (!clash) break;
    serial = serialFor();
  }

  const certificate = await prisma.certificate.create({
    data: {
      serial,
      userId,
      courseId,
      userName: user.name,
      courseTitleAr: course.titleAr,
      courseTitleEn: course.titleEn,
      score: best && best.totalPoints ? Math.round((best.score / best.totalPoints) * 100) : null,
    },
  });

  await notifyUsers([
    {
      userId,
      type: "CERTIFICATE",
      titleAr: "شهادتك جاهزة",
      titleEn: "Your certificate is ready",
      bodyAr: `أكملت كورس ${course.titleAr}. رقم الشهادة ${certificate.serial}.`,
      bodyEn: `You completed ${course.titleEn}. Certificate number ${certificate.serial}.`,
      href: `/certificates/${certificate.serial}`,
    },
  ]);

  return certificate;
}

export async function getCertificateBySerial(serial: string) {
  return prisma.certificate.findUnique({
    where: { serial },
    include: {
      user: { select: { name: true, email: true } },
      course: { select: { slug: true, titleAr: true, titleEn: true } },
    },
  });
}

export async function certificatesForUser(userId: string) {
  return prisma.certificate.findMany({
    where: { userId },
    orderBy: { issuedAt: "desc" },
    include: { course: { select: { slug: true, titleAr: true, titleEn: true } } },
  });
}
