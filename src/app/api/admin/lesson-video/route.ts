import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Hard ceiling for one uploaded lesson video. Postgres holds the bytes. */
const MAX_VIDEO_BYTES = 300 * 1024 * 1024;

/**
 * Step 1 of a chunked lesson-video upload. Vercel caps a serverless request
 * body at ~4.5 MB, so the browser sends the file in pieces: this creates the
 * empty row, the chunk route appends to it, and the finish route seals it.
 */
export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  try {
    const body = await request.json();
    const name = clampText(body.name, 200) || "lesson-video.mp4";
    const mimeType = clampText(body.mimeType, 80) || "video/mp4";
    const sizeBytes = Math.max(0, Math.min(Number(body.sizeBytes) || 0, MAX_VIDEO_BYTES));

    if (!mimeType.startsWith("video/")) return badRequest("not_a_video");
    if (sizeBytes <= 0) return badRequest("empty_file");
    if (sizeBytes > MAX_VIDEO_BYTES) return badRequest("file_too_large");

    const media = await prisma.media.create({
      data: {
        name,
        folder: "videos",
        mimeType,
        sizeBytes: 0,
        data: Buffer.alloc(0),
      },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, mediaId: media.id, maxBytes: MAX_VIDEO_BYTES });
  } catch (err) {
    return serverError(err);
  }
}
