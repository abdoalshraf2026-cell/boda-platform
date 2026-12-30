import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { badRequest, requireAdminApi, serverError } from "@/lib/admin-api";

export const runtime = "nodejs";
export const maxDuration = 300;

/** Comfortably under Vercel's 4.5 MB request-body limit. */
const MAX_CHUNK_BYTES = 4 * 1024 * 1024;

/** Appends one piece of the file. The browser sends the pieces in order. */
export async function PUT(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const row = await prisma.media.findUnique({ where: { id }, select: { folder: true, mimeType: true } });
    if (!row || row.folder !== "videos") return badRequest("not_found");

    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.byteLength === 0) return badRequest("empty_chunk");
    if (bytes.byteLength > MAX_CHUNK_BYTES) return badRequest("chunk_too_large");

    // Appended inside Postgres, so a 100 MB file never passes through memory here.
    await prisma.$executeRaw`
      UPDATE "Media"
      SET data = COALESCE(data, ''::bytea) || ${bytes}::bytea,
          "sizeBytes" = "sizeBytes" + ${bytes.byteLength},
          "updatedAt" = now()
      WHERE id = ${id}
    `;

    return NextResponse.json({ ok: true, added: bytes.byteLength });
  } catch (err) {
    return serverError(err);
  }
}

/** Seals the upload and hands back the key the lesson stores. */
export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    const row = await prisma.media.findUnique({
      where: { id },
      select: { folder: true, sizeBytes: true, mimeType: true, name: true },
    });
    if (!row || row.folder !== "videos") return badRequest("not_found");
    if (!row.sizeBytes) return badRequest("empty_file");

    return NextResponse.json({
      ok: true,
      key: `media:${id}`,
      size: row.sizeBytes,
      mimeType: row.mimeType,
      name: row.name,
    });
  } catch (err) {
    return serverError(err);
  }
}

/** Removes a half-finished or replaced upload. */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { error } = await requireAdminApi();
  if (error) return error;

  const { id } = await ctx.params;
  try {
    await prisma.media.deleteMany({ where: { id, folder: "videos" } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
