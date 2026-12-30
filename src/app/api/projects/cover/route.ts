import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, serverError } from "@/lib/admin-api";
import { getApiUser } from "@/lib/session";
import { toWebp, webpName } from "@/lib/image";
import { clampText } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

/**
 * Cover upload for a student project. Any signed-in user may upload here (the
 * admin media route is admin-only). The picture is re-encoded to WebP and kept
 * in the media table, the same place every other site image lives, so it serves
 * from /api/media-file/<id> and survives a redeploy.
 */
export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return badRequest("missing_file");
    if (!ALLOWED.includes(file.type)) return badRequest("bad_type");
    if (file.size > MAX_BYTES) return NextResponse.json({ ok: false, error: "file_too_large" }, { status: 413 });

    const raw = Buffer.from(await file.arrayBuffer());
    if (raw.byteLength === 0) return badRequest("empty_file");
    const image = await toWebp(raw, file.type);
    const item = await prisma.media.create({
      data: {
        name: clampText(image.converted ? webpName(file.name) : file.name, 160) || "cover",
        folder: "projects",
        mimeType: image.mimeType,
        sizeBytes: image.data.byteLength,
        data: new Uint8Array(image.data),
        createdById: user.id,
      },
      select: { id: true, sizeBytes: true },
    });
    return NextResponse.json({ ok: true, key: `/api/media-file/${item.id}`, size: item.sizeBytes });
  } catch (err) {
    return serverError(err);
  }
}
