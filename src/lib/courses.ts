import "server-only";
import { prisma } from "./db";

export async function listPublishedCourses(opts: {
  categorySlug?: string;
  q?: string;
  level?: string;
  take?: number;
} = {}) {
  const { categorySlug, q, level, take } = opts;
  return prisma.course.findMany({
    where: {
      isPublished: true,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(level ? { level } : {}),
      ...(q
        ? {
            OR: [
              { titleAr: { contains: q } },
              { titleEn: { contains: q } },
              { summaryAr: { contains: q } },
              { summaryEn: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
      _count: { select: { lessons: true, enrollments: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    ...(take ? { take } : {}),
  });
}

export async function listCategories() {
  return prisma.category.findMany({
    orderBy: { order: "asc" },
    include: { _count: { select: { courses: { where: { isPublished: true } } } } },
  });
}

export async function getCourseBySlug(slug: string) {
  return prisma.course.findUnique({
    where: { slug },
    include: {
      category: true,
      sections: {
        orderBy: { order: "asc" },
        include: {
          lessons: {
            where: { isPublished: true },
            orderBy: { order: "asc" },
            include: { video: true },
          },
        },
      },
      quizzes: { where: { isPublished: true }, select: { id: true, titleAr: true, titleEn: true, passScore: true } },
      _count: { select: { lessons: true, enrollments: true } },
    },
  });
}

export type CourseDetail = Awaited<ReturnType<typeof getCourseBySlug>>;

export async function getEnrollment(userId: string, courseId: string) {
  return prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
  });
}

export async function canAccessCourse(
  user: { id: string; role: string } | null,
  courseId: string
): Promise<boolean> {
  if (!user) return false;
  if (user.role === "ADMIN") return true;
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId: user.id, courseId } },
  });
  return Boolean(enrollment && enrollment.status !== "CANCELLED");
}

export type ProgressSummary = { total: number; completed: number; percent: number };

/** Progress for several courses at once, computed from the Progress table. */
export async function progressForCourses(
  userId: string,
  courseIds: string[]
): Promise<Map<string, ProgressSummary>> {
  const result = new Map<string, ProgressSummary>();
  if (!courseIds.length) return result;

  const [lessonCounts, completedCounts] = await Promise.all([
    prisma.lesson.groupBy({
      by: ["courseId"],
      where: { courseId: { in: courseIds }, isPublished: true },
      _count: { _all: true },
    }),
    prisma.progress.groupBy({
      by: ["courseId"],
      where: { userId, courseId: { in: courseIds }, completed: true },
      _count: { _all: true },
    }),
  ]);

  const totals = new Map(lessonCounts.map((row) => [row.courseId, row._count._all]));
  const done = new Map(completedCounts.map((row) => [row.courseId, row._count._all]));

  for (const id of courseIds) {
    const total = totals.get(id) ?? 0;
    const completed = Math.min(done.get(id) ?? 0, total);
    result.set(id, {
      total,
      completed,
      percent: total ? Math.round((completed / total) * 100) : 0,
    });
  }
  return result;
}

export async function courseLessonIds(courseId: string): Promise<string[]> {
  const lessons = await prisma.lesson.findMany({
    where: { courseId, isPublished: true },
    orderBy: [{ section: { order: "asc" } }, { order: "asc" }],
    select: { id: true },
  });
  return lessons.map((lesson) => lesson.id);
}

/** Flat ordered lesson list for the player sidebar and prev/next. */
export async function orderedLessons(courseId: string) {
  return prisma.lesson.findMany({
    where: { courseId, isPublished: true },
    orderBy: [{ section: { order: "asc" } }, { order: "asc" }],
    include: { section: true, video: true },
  });
}

/** Marks a course complete and issues a certificate when every lesson is done. */
export async function syncEnrollmentCompletion(userId: string, courseId: string) {
  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    include: { course: true },
  });
  if (!enrollment) return null;

  const summary = (await progressForCourses(userId, [courseId])).get(courseId);
  const complete = Boolean(summary && summary.total > 0 && summary.completed >= summary.total);

  if (complete && enrollment.status !== "COMPLETED") {
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
  } else if (!complete && enrollment.status === "COMPLETED") {
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { status: "ACTIVE", completedAt: null },
    });
  }
  return summary ?? null;
}
