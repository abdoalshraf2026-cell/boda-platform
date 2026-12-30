import { NextResponse } from "next/server";
import { requireAdminApi, badRequest, serverError } from "@/lib/admin-api";
import { buildKey, storage } from "@/lib/storage";
import { toWebp, webpName } from "@/lib/image";

export const runtime = "nodejs";
export const maxDuration = 300;

const LIMITS: Record<string, number> = {
  video: 2 * 1024 * 1024 * 1024,
  cover: 12 * 1024 * 1024,
  avatar: 6 * 1024 * 1024,
  project: 12 * 1024 * 1024,
  post: 12 * 1024 * 1024,
};

/**
 * Streams an upload straight to the storage driver (no full buffering in memory).
 * The browser sends the raw file body with X-File-Name / X-Target headers and gets
 * progress from its own XHR upload events.
 */
export async function POST(request: Request) {
  const { error } = await requireAdminApi();
  if (error) return error;

  if (!request.body) return badRequest("empty_body");

  const target = (request.headers.get("x-target") || "video").toLowerCase();
  const folder =
    target === "cover" ? "covers" : target === "avatar" ? "avatars" : target === "project" ? "projects" : target === "post" ? "posts" : "videos";
  const maxBytes = LIMITS[target] ?? LIMITS.video;

  const rawName = request.headers.get("x-file-name") || "upload";
  let fileName = "upload";
  try {
    fileName = decodeURIComponent(rawName);
  } catch {
    fileName = rawName;
  }

  const contentType = request.headers.get("content-type") || undefined;
  if (folder === "videos" && contentType && !contentType.startsWith("video/")) {
    return badRequest("not_a_video");
  }

  const imageTarget = ["covers", "avatars", "projects", "posts"].includes(folder);
  const isImage = Boolean(contentType && contentType.startsWith("image/"));

  try {
    // Pictures are re-encoded to WebP before they are stored; videos stream as they are.
    if (imageTarget && isImage) {
      const incoming = Buffer.from(await request.arrayBuffer());
      if (incoming.byteLength > maxBytes) return badRequest("file_too_large");
      if (incoming.byteLength === 0) return badRequest("empty_file");
      const image = await toWebp(incoming, contentType as string);
      const key = buildKey(folder, image.converted ? webpName(fileName) : fileName);
      const stored = await storage.putBuffer(key, image.data, image.mimeType);
      return NextResponse.json({
        ok: true,
        key: stored.key,
        size: stored.size,
        url: storage.url(stored.key),
        contentType: image.mimeType,
        originalBytes: image.originalBytes,
      });
    }

    const key = buildKey(folder, fileName);
    const stored = await storage.putStream(key, request.body, { maxBytes, contentType });
    if (stored.size === 0) {
      await storage.delete(key).catch(() => null);
      return badRequest("empty_file");
    }
    return NextResponse.json({
      ok: true,
      key: stored.key,
      size: stored.size,
      url: storage.url(stored.key),
      contentType: stored.contentType,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "file too large") {
      return NextResponse.json({ ok: false, error: "file_too_large" }, { status: 413 });
    }
    return serverError(err);
  }
}
