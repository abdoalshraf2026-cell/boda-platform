import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { syncEnrollmentCompletion } from "@/lib/courses";
import { maybeIssueCertificate } from "@/lib/certificates";
import { awardPoints } from "@/lib/points";

export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  let payload: { lessonId?: string; position?: number; completed?: boolean } = {};
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_request" }, { status: 400 });
  }

  const lessonId = String(payload.lessonId ?? "");
  if (!lessonId) return NextResponse.json({ ok: false, error: "missing_lesson" }, { status: 400 });

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { course: { select: { id: true, isPublished: true, slug: true } } },
  });
  if (!lesson) return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });

  if (user.role !== "ADMIN") {
    if (!lesson.course.isPublished || !lesson.isPublished) {
      return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
    }
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: lesson.course.id } },
    });
    if (!enrollment || enrollment.status === "CANCELLED") {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }
  }

  const maxPosition = lesson.durationSeconds > 0 ? lesson.durationSeconds : 24 * 3600;
  const position = Math.max(0, Math.min(Number(payload.position ?? 0) || 0, maxPosition));
  const wantsComplete = payload.completed === true;

  const existing = await prisma.progress.findUnique({
    where: { userId_lessonId: { userId: user.id, lessonId } },
  });

  const completed = wantsComplete ? true : (existing?.completed ?? false);

  const progress = await prisma.progress.upsert({
    where: { userId_lessonId: { userId: user.id, lessonId } },
    create: {
      userId: user.id,
      courseId: lesson.course.id,
      lessonId,
      positionSeconds: position,
      completed,
      completedAt: completed ? new Date() : null,
    },
    update: {
      positionSeconds: position,
      completed,
      ...(wantsComplete ? { completedAt: existing?.completedAt ?? new Date() } : {}),
    },
  });

  if (wantsComplete) await awardPoints(user.id, "LESSON", lessonId);

  await prisma.enrollment.updateMany({
    where: { userId: user.id, courseId: lesson.course.id },
    data: { lastLessonId: lessonId, lastActivityAt: new Date() },
  });

  const summary = await syncEnrollmentCompletion(user.id, lesson.course.id);
  const certificate =
    summary && summary.total > 0 && summary.completed >= summary.total
      ? await maybeIssueCertificate(user.id, lesson.course.id)
      : null;
  if (certificate) await awardPoints(user.id, "COURSE", lesson.course.id);

  return NextResponse.json({
    ok: true,
    completed: progress.completed,
    position: progress.positionSeconds,
    percent: summary?.percent ?? 0,
    completedLessons: summary?.completed ?? 0,
    totalLessons: summary?.total ?? 0,
    certificateSerial: certificate?.serial ?? null,
  });
}
