import "server-only";
import sharp from "sharp";
import { prisma } from "@/lib/db";

const WIDTH = 1200;
const HEIGHT = 630;

/** Reads a media row behind /api/media-file/<id>. */
async function mediaBytes(key: string | null | undefined): Promise<Buffer | null> {
  if (!key) return null;
  if (!key.startsWith("/api/media-file/")) return null;
  const id = key.slice("/api/media-file/".length).split(/[?#]/)[0];
  if (!id) return null;
  const row = await prisma.media.findUnique({ where: { id }, select: { data: true } });
  return row?.data ? Buffer.from(row.data) : null;
}

/**
 * A 1200x630 JPEG for link previews. Most chat apps will not show a WebP
 * preview, so the artwork is re-encoded here rather than linked directly.
 */
export async function socialCard(key: string | null | undefined): Promise<Buffer> {
  const source = await mediaBytes(key);
  if (!source) return placeholder();
  try {
    return await sharp(source)
      .resize(WIDTH, HEIGHT, { fit: "cover", position: "centre" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toBuffer();
  } catch {
    return placeholder();
  }
}

async function placeholder(): Promise<Buffer> {
  // Nothing to show: the site's black with the same blue glow the pages use.
  const svg = `<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="g" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="#0b2a6b"/><stop offset="60%" stop-color="#05070d"/><stop offset="100%" stop-color="#03050a"/>
    </radialGradient></defs>
    <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#g)"/>
  </svg>`;
  return sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();
}

export function imageResponse(buffer: Buffer): Response {
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}
