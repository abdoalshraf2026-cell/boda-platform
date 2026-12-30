import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, serverError } from "@/lib/admin-api";
import { getApiUser } from "@/lib/session";
import { clampText } from "@/lib/utils";

const DAILY_CAP = 3;

function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return (base || "project") + "-" + Math.random().toString(36).slice(2, 7);
}

/** Any signed-in student can showcase a project. Capped at three a day. */
export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const today = await prisma.project.count({ where: { authorId: user.id, createdAt: { gte: since } } });
    if (today >= DAILY_CAP) return NextResponse.json({ ok: false, error: "daily_limit" }, { status: 429 });

    const body = await request.json();
    const titleAr = clampText(body.titleAr ?? body.titleEn ?? "", 120);
    const briefAr = clampText(body.briefAr ?? body.briefEn ?? "", 1200);
    if (titleAr.length < 3) return badRequest("title_required");
    if (briefAr.length < 10) return badRequest("description_required");

    const rawLink = clampText(body.linkUrl ?? "", 400).trim();
    const linkUrl = rawLink && /^https?:\/\//i.test(rawLink) ? rawLink : "";
    const imageKey = clampText(body.imageKey ?? "", 300);
    const courseId = body.courseId ? String(body.courseId) : null;
    const course = courseId ? await prisma.course.findFirst({ where: { id: courseId, isPublished: true }, select: { id: true } }) : null;

    const project = await prisma.project.create({
      data: {
        slug: slugify(titleAr),
        titleAr,
        titleEn: clampText(body.titleEn ?? titleAr, 120),
        briefAr,
        briefEn: clampText(body.briefEn ?? briefAr, 1200),
        track: clampText(body.track ?? "student", 40) || "student",
        tools: clampText(body.tools ?? "", 200),
        stepsAr: "",
        stepsEn: "",
        difficulty: "BEGINNER",
        imageKey,
        linkUrl,
        courseId: course?.id ?? null,
        authorId: user.id,
        isPublished: true,
      },
      select: { id: true, slug: true, titleAr: true },
    });
    return NextResponse.json({ ok: true, project });
  } catch (err) {
    return serverError(err);
  }
}
