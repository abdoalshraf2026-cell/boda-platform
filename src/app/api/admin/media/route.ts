import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";
import { clampText } from "@/lib/utils";
import { toWebp, webpName } from "@/lib/image";

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"];

/** List the media library. */
export async function GET() {
  const { error } = await requireAdminApi();
  if (error) return error;
  try {
    const items = await prisma.media.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        folder: true,
        mimeType: true,
        sizeBytes: true,
        url: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ ok: true, items });
  } catch (err) {
    return serverError(err);
  }
}

/**
 * Upload one image. The bytes are kept in the database while the object store
 * is unavailable, so the library works without it. Images only, 3 MB ceiling.
 */
export async function POST(request: Request) {
  const { user, error } = await requireAdminApi();
  if (error) return error;

  try {
    const form = await request.formData();
    const file = form.get("file");
    const folder = clampText(form.get("folder"), 40) || "general";
    if (!(file instanceof File)) return badRequest("missing_file");
    if (!ALLOWED.includes(file.type)) return badRequest("bad_type");
    if (file.size > MAX_BYTES) return badRequest("too_large");

    const raw = Buffer.from(await file.arrayBuffer());
    const image = await toWebp(raw, file.type);
    const item = await prisma.media.create({
      data: {
        name: clampText(image.converted ? webpName(file.name) : file.name, 160) || "image",
        folder,
        mimeType: image.mimeType,
        sizeBytes: image.data.byteLength,
        data: new Uint8Array(image.data),
        createdById: user.id,
      },
      select: { id: true, name: true, folder: true, mimeType: true, sizeBytes: true, url: true, createdAt: true },
    });
    return NextResponse.json({ ok: true, item, originalBytes: image.originalBytes, converted: image.converted });
  } catch (err) {
    return serverError(err);
  }
}
