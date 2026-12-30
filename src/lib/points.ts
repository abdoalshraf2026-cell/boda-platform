import "server-only";
import { prisma } from "./db";

export const POINTS = { LESSON: 10, COURSE: 50, QUIZ: 30 } as const;

export const LEVELS = [
  { min: 0, ar: "مبتدئ", en: "Beginner" },
  { min: 100, ar: "متعلّم", en: "Learner" },
  { min: 250, ar: "مجتهد", en: "Hard worker" },
  { min: 500, ar: "متقدم", en: "Advanced" },
  { min: 1000, ar: "محترف", en: "Professional" },
];

export function levelFor(points: number) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i += 1) if (points >= LEVELS[i].min) index = i;
  const next = LEVELS[index + 1];
  return {
    index: index + 1,
    label: LEVELS[index],
    nextAt: next?.min ?? null,
    toNext: next ? Math.max(0, next.min - points) : 0,
  };
}

/** Awards points once per (user, type, refId). Safe to call repeatedly. */
export async function awardPoints(userId: string, type: keyof typeof POINTS, refId: string) {
  try {
    await prisma.pointEvent.create({
      data: { userId, type, refId, points: POINTS[type] },
    });
    return POINTS[type];
  } catch {
    return 0; // already awarded for this ref
  }
}

export type LearnerStats = {
  points: number;
  lessons: number;
  courses: number;
  quizzes: number;
};

export async function learnerStats(userId: string): Promise<LearnerStats> {
  const [points, lessons, courses, quizzes] = await Promise.all([
    prisma.pointEvent.aggregate({ where: { userId }, _sum: { points: true } }),
    prisma.progress.count({ where: { userId, completed: true } }),
    prisma.enrollment.count({ where: { userId, status: "COMPLETED" } }),
    prisma.quizResult.count({ where: { userId, passed: true } }).catch(() => 0),
  ]);
  return {
    points: points._sum.points ?? 0,
    lessons,
    courses,
    quizzes,
  };
}

export type Badge = { key: string; ar: string; en: string; earned: boolean; hint: string };

export function badgesFor(stats: LearnerStats): Badge[] {
  return [
    { key: "first-lesson", ar: "أول خطوة", en: "First step", earned: stats.lessons >= 1, hint: "درس واحد" },
    { key: "five-lessons", ar: "خمس دروس", en: "Five lessons", earned: stats.lessons >= 5, hint: "5 دروس" },
    { key: "ten-lessons", ar: "عشر دروس", en: "Ten lessons", earned: stats.lessons >= 10, hint: "10 دروس" },
    { key: "first-course", ar: "أول كورس كامل", en: "First course", earned: stats.courses >= 1, hint: "كورس مكتمل" },
    { key: "three-courses", ar: "ثلاثة كورسات", en: "Three courses", earned: stats.courses >= 3, hint: "3 كورسات" },
    { key: "first-quiz", ar: "نجحت في اختبار", en: "Quiz passed", earned: stats.quizzes >= 1, hint: "اختبار ناجح" },
    { key: "hundred", ar: "١٠٠ نقطة", en: "100 points", earned: stats.points >= 100, hint: "100 نقطة" },
    { key: "five-hundred", ar: "٥٠٠ نقطة", en: "500 points", earned: stats.points >= 500, hint: "500 نقطة" },
  ];
}

export async function leaderboard(take = 20) {
  const rows = await prisma.pointEvent.groupBy({
    by: ["userId"],
    _sum: { points: true },
    orderBy: { _sum: { points: "desc" } },
    take,
  });
  if (!rows.length) return [];
  const users = await prisma.user.findMany({
    where: { id: { in: rows.map((row) => row.userId) } },
    select: { id: true, name: true, avatarKey: true },
  });
  const byId = new Map(users.map((user) => [user.id, user]));
  return rows.map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    name: byId.get(row.userId)?.name ?? "—",
    points: row._sum.points ?? 0,
  }));
}
