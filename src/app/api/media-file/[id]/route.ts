import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/** Serves an image kept in the media library. Public: these are site assets. */
export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const item = await prisma.media.findUnique({
    where: { id },
    select: { data: true, mimeType: true, name: true, folder: true },
  });
  if (!item?.data) return new NextResponse("Not found", { status: 404 });
  // Lesson videos live in the same table but are only served by the gated
  // stream at /api/video/[videoId], which checks enrolment on every request.
  if (item.folder === "videos" || item.mimeType?.startsWith("video/")) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(new Uint8Array(item.data), {
    status: 200,
    headers: {
      "Content-Type": item.mimeType || "image/jpeg",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
      "Content-Disposition": `inline; filename="${encodeURIComponent(item.name)}"`,
    },
  });
}
