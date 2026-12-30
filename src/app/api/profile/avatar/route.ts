import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getApiUser } from "@/lib/session";
import { buildKey, storage } from "@/lib/storage";
import { toWebp, webpName } from "@/lib/image";

export const runtime = "nodejs";

/** Avatar upload for any signed-in user. */
export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ ok: false, error: "unauthenticated" }, { status: 401 });
  if (!request.body) return NextResponse.json({ ok: false, error: "empty_body" }, { status: 400 });

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.startsWith("image/")) {
    return NextResponse.json({ ok: false, error: "not_an_image" }, { status: 400 });
  }

  const rawName = request.headers.get("x-file-name") || "avatar.jpg";
  let fileName = "avatar.jpg";
  try {
    fileName = decodeURIComponent(rawName);
  } catch {
    fileName = rawName;
  }

  try {
    const incoming = Buffer.from(await request.arrayBuffer());
    if (incoming.byteLength > 6 * 1024 * 1024) {
      return NextResponse.json({ ok: false, error: "file_too_large" }, { status: 413 });
    }
    const image = await toWebp(incoming, contentType);
    const key = buildKey("avatars", image.converted ? webpName(fileName) : fileName);
    const stored = await storage.putBuffer(key, image.data, image.mimeType);

    const previous = await prisma.user.findUnique({ where: { id: user.id }, select: { avatarKey: true } });
    if (previous?.avatarKey) await storage.delete(previous.avatarKey).catch(() => null);
    await prisma.user.update({ where: { id: user.id }, data: { avatarKey: stored.key } });

    return NextResponse.json({ ok: true, key: stored.key, url: storage.url(stored.key) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "file too large") {
      return NextResponse.json({ ok: false, error: "file_too_large" }, { status: 413 });
    }
    console.error("[avatar]", error);
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }
}
