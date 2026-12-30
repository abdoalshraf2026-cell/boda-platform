import sharp from "sharp";

/** Images that should not be re-encoded (animation would be lost). */
const KEEP_AS_IS = new Set(["image/gif"]);

export type ConvertedImage = {
  data: Buffer;
  mimeType: string;
  extension: string;
  originalBytes: number;
  converted: boolean;
};

/**
 * Turns an uploaded image into WebP: smaller on the wire, supported everywhere.
 * Animated GIFs and anything sharp refuses are kept exactly as uploaded.
 */
export async function toWebp(input: Buffer, mimeType: string): Promise<ConvertedImage> {
  const originalBytes = input.byteLength;
  if (KEEP_AS_IS.has(mimeType)) {
    return { data: input, mimeType, extension: mimeType.split("/")[1] || "bin", originalBytes, converted: false };
  }
  try {
    const output = await sharp(input, { animated: false })
      .rotate()
      .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
    if (output.byteLength >= originalBytes && mimeType === "image/webp") {
      return { data: input, mimeType, extension: "webp", originalBytes, converted: false };
    }
    return { data: output, mimeType: "image/webp", extension: "webp", originalBytes, converted: true };
  } catch {
    return { data: input, mimeType, extension: (mimeType.split("/")[1] || "bin"), originalBytes, converted: false };
  }
}

export function webpName(name: string): string {
  const base = (name || "image").replace(/\.[a-zA-Z0-9]+$/, "");
  return `${base || "image"}.webp`;
}
