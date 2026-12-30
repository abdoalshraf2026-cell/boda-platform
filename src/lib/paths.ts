import "server-only";
import { prisma } from "./db";

export async function listVisiblePaths() {
  return prisma.learningPath.findMany({
    where: { isVisible: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: {
      courses: {
        orderBy: { order: "asc" },
        include: { course: { select: { id: true, slug: true, titleAr: true, titleEn: true, coverKey: true, durationMinutes: true, readingPages: true } } },
      },
    },
  });
}

export async function getPathBySlug(slug: string) {
  return prisma.learningPath.findUnique({
    where: { slug },
    include: {
      courses: {
        orderBy: { order: "asc" },
        include: {
          course: {
            select: {
              id: true,
              slug: true,
              titleAr: true,
              titleEn: true,
              summaryAr: true,
              summaryEn: true,
              coverKey: true,
              durationMinutes: true,
              readingPages: true,
              priceCents: true,
              isPublished: true,
              _count: { select: { lessons: true } },
            },
          },
        },
      },
    },
  });
}
