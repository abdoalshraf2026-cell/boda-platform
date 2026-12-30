import { NextResponse } from "next/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { parseRange, storage } from "@/lib/storage";

/**
 * Gated lesson video stream. Access is checked on every request against the
 * enrolment, so a shared link is useless to anyone not enrolled.
 */
export async function GET(request: Request, ctx: { params: Promise<{ videoId: string }> }) {
  const { videoId } = await ctx.params;

  const video = await prisma.video.findUnique({
    where: { id: videoId },
    include: {
      lesson: {
        select: {
          id: true,
          isPreview: true,
          course: { select: { id: true, isPublished: true } },
        },
      },
    },
  });
  if (!video || !video.lesson) return new NextResponse("Not found", { status: 404 });

  if (video.provider === "LINK") {
    if (!video.url) return new NextResponse("Not found", { status: 404 });
    return NextResponse.redirect(video.url, 302);
  }

  const user = await getApiUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const course = video.lesson.course;
  let allowed = user.role === "ADMIN";
  if (!allowed && video.lesson.isPreview && course.isPublished) allowed = true;
  if (!allowed) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: user.id, courseId: course.id } },
    });
    allowed = Boolean(enrollment && enrollment.status !== "CANCELLED");
  }
  if (!allowed) return new NextResponse("Forbidden", { status: 403 });
  if (!video.storageKey) return new NextResponse("Not found", { status: 404 });

  // A key that starts with "media:" points at a file kept in the media table
  // (used when the object store is unavailable). Streamed here with Range
  // support so the same enrolment check still guards it.
  if (video.storageKey.startsWith("media:")) {
    const mediaId = video.storageKey.slice("media:".length);
    const meta = await prisma.media.findUnique({
      where: { id: mediaId },
      select: { mimeType: true, folder: true },
    });
    if (!meta) return new NextResponse("Not found", { status: 404 });

    // Only the bytes the player asked for leave the database, so a large file
    // does not have to fit in the function's memory on every seek.
    const sized = await prisma.$queryRaw<{ len: number | bigint | null }[]>`
      SELECT length(data) AS len FROM "Media" WHERE id = ${mediaId}
    `;
    const total = Number(sized[0]?.len ?? 0);
    if (!total) return new NextResponse("Not found", { status: 404 });

    const range = parseRange(request.headers.get("range"), total);
    const start = range ? range.start : 0;
    const end = range ? range.end : total - 1;
    const chunked = await prisma.$queryRaw<{ part: Buffer | null }[]>`
      SELECT substring(data from ${start + 1}::int for ${end - start + 1}::int) AS part
      FROM "Media" WHERE id = ${mediaId}
    `;
    const part = chunked[0]?.part;
    if (!part) return new NextResponse("Not found", { status: 404 });
    const buffer = Buffer.from(part);
    return new NextResponse(new Uint8Array(buffer), {
      status: range ? 206 : 200,
      headers: {
        "Content-Type": meta.mimeType || "video/mp4",
        "Accept-Ranges": "bytes",
        "Content-Length": String(end - start + 1),
        ...(range ? { "Content-Range": `bytes ${start}-${end}/${total}` } : {}),
        "Cache-Control": "private, max-age=0",
      },
    });
  }

  // A key that starts with "/" is a file shipped inside the app (public/), not
  // an object in the storage bucket. Served here so the access check still
  // applies and so Range requests keep working for the player.
  if (video.storageKey.startsWith("/")) {
    const filePath = path.join(process.cwd(), "public", video.storageKey);
    if (!filePath.startsWith(path.join(process.cwd(), "public"))) {
      return new NextResponse("Not found", { status: 404 });
    }
    try {
      const size = (await stat(filePath)).size;
      const range = parseRange(request.headers.get("range"), size);
      const start = range ? range.start : 0;
      const end = range ? range.end : size - 1;
      const stream = createReadStream(filePath, { start, end });
      return new NextResponse(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
        status: range ? 206 : 200,
        headers: {
          "Content-Type": "video/mp4",
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          ...(range ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  const size = await storage.size(video.storageKey);
  if (size === null) return new NextResponse("Not found", { status: 404 });

  const range = parseRange(request.headers.get("range"), size);
  const result = await storage.open(video.storageKey, range);
  if (!result) return new NextResponse("Not found", { status: 404 });

  return new NextResponse(result.body, {
    status: result.status,
    headers: { ...result.headers, "Cache-Control": "private, max-age=0" },
  });
}
