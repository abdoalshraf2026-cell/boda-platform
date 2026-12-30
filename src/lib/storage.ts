/**
 * Storage abstraction. The app only ever talks to this interface, so the
 * driver can be local disk (development) or Vercel Blob (production) without
 * touching a single page.
 *
 * Keys: with the local driver a key is a path like "videos/abc.mp4"; with the
 * Blob driver a key is the blob's public URL. Always build links with
 * `assetUrl()` (images) or `/api/video/<id>` (gated lesson videos), never by
 * string-concatenating a key.
 */
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

export type StoredObject = {
  key: string;
  size: number;
  contentType: string;
};

export type OpenResult = {
  status: number;
  headers: Record<string, string>;
  body: ReadableStream<Uint8Array>;
};

export interface StorageDriver {
  readonly name: string;
  readonly kind: "local" | "blob";
  putBuffer(key: string, data: Buffer, contentType?: string): Promise<StoredObject>;
  putStream(
    key: string,
    stream: ReadableStream<Uint8Array>,
    opts?: { maxBytes?: number; contentType?: string }
  ): Promise<StoredObject>;
  /** Range-aware read. Returns null when the object does not exist. */
  open(key: string, range?: { start: number; end: number } | null): Promise<OpenResult | null>;
  size(key: string): Promise<number | null>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  /** A URL the browser can use directly (public assets only). */
  url(key: string): string;
}

const MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".ogv": "video/ogg",
  ".mkv": "video/x-matroska",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

export function contentTypeFor(key: string, fallback = "application/octet-stream"): string {
  return MIME[path.extname(key).toLowerCase()] ?? fallback;
}

export function safeKey(raw: string): string {
  const cleaned = raw
    .replace(/\\/g, "/")
    .split("/")
    .filter((part) => part && part !== "." && part !== "..")
    .map((part) => part.replace(/[^A-Za-z0-9._\-\u0600-\u06FF ]/g, "_"))
    .join("/");
  if (!cleaned) throw new Error("invalid storage key");
  return cleaned;
}

export type UploadFolder = "videos" | "covers" | "avatars" | "projects" | "posts";

export function buildPathname(folder: UploadFolder, originalName: string): string {
  const ext = (path.extname(originalName) || "").toLowerCase().slice(0, 10);
  const base = path
    .basename(originalName, path.extname(originalName))
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `${folder}/${Date.now().toString(36)}-${randomUUID().slice(0, 8)}-${base || "file"}${ext}`;
}

/** Kept for the local driver's key shape. */
export function buildKey(folder: UploadFolder, originalName: string): string {
  return safeKey(buildPathname(folder, originalName));
}

class LocalDiskDriver implements StorageDriver {
  readonly name = "local";
  readonly kind = "local" as const;
  private root: string;

  constructor(root: string) {
    this.root = path.resolve(root);
  }

  private abs(key: string): string {
    const resolved = path.resolve(this.root, safeKey(key));
    if (!resolved.startsWith(this.root + path.sep) && resolved !== this.root) {
      throw new Error("storage key escapes root");
    }
    return resolved;
  }

  async putBuffer(key: string, data: Buffer, _contentType?: string): Promise<StoredObject> {
    const abs = this.abs(key);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, data);
    return { key, size: data.byteLength, contentType: contentTypeFor(key) };
  }

  async putStream(
    key: string,
    stream: ReadableStream<Uint8Array>,
    opts: { maxBytes?: number; contentType?: string } = {}
  ): Promise<StoredObject> {
    const abs = this.abs(key);
    await mkdir(path.dirname(abs), { recursive: true });
    const max = opts.maxBytes ?? 2 * 1024 * 1024 * 1024;
    let written = 0;
    const nodeStream = Readable.fromWeb(stream as never);
    const counter = new Transform({
      transform(chunk, _enc, cb) {
        written += chunk.length;
        if (written > max) {
          cb(new Error("file too large"));
          return;
        }
        cb(null, chunk);
      },
    });
    try {
      await pipeline(nodeStream, counter, createWriteStream(abs));
    } catch (error) {
      await unlink(abs).catch(() => null);
      throw error;
    }
    return { key, size: written, contentType: opts.contentType ?? contentTypeFor(key) };
  }

  async open(key: string, range?: { start: number; end: number } | null): Promise<OpenResult | null> {
    const size = await this.size(key);
    if (size === null) return null;
    const contentType = contentTypeFor(key);
    if (range) {
      const stream = createReadStream(this.abs(key), range);
      return {
        status: 206,
        headers: {
          "Content-Type": contentType,
          "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
          "Content-Length": String(range.end - range.start + 1),
          "Accept-Ranges": "bytes",
        },
        body: Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>,
      };
    }
    const stream = createReadStream(this.abs(key));
    return {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(size),
        "Accept-Ranges": "bytes",
      },
      body: Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>,
    };
  }

  async size(key: string): Promise<number | null> {
    try {
      const s = await stat(this.abs(key));
      return s.isFile() ? s.size : null;
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    await unlink(this.abs(key)).catch(() => null);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.size(key)) !== null;
  }

  url(key: string): string {
    return `/api/media/${safeKey(key)}`;
  }
}

class VercelBlobDriver implements StorageDriver {
  readonly name = "vercel-blob";
  readonly kind = "blob" as const;

  private async sdk() {
    return import("@vercel/blob");
  }

  async putBuffer(key: string, data: Buffer, contentType?: string): Promise<StoredObject> {
    const { put } = await this.sdk();
    const result = await put(key, data, {
      access: "public",
      contentType: contentType ?? contentTypeFor(key),
      addRandomSuffix: false,
    });
    return { key: result.url, size: data.byteLength, contentType: contentType ?? contentTypeFor(key) };
  }

  async putStream(
    key: string,
    stream: ReadableStream<Uint8Array>,
    opts: { maxBytes?: number; contentType?: string } = {}
  ): Promise<StoredObject> {
    const { put } = await this.sdk();
    const result = await put(key, stream, {
      access: "public",
      contentType: opts.contentType ?? contentTypeFor(key),
      addRandomSuffix: false,
      multipart: true,
    });
    return { key: result.url, size: 0, contentType: opts.contentType ?? contentTypeFor(key) };
  }

  async open(key: string, range?: { start: number; end: number } | null): Promise<OpenResult | null> {
    const headers: Record<string, string> = {};
    if (range) headers.Range = `bytes=${range.start}-${range.end}`;
    const response = await fetch(key, { headers, cache: "no-store" });
    if (!response.ok && response.status !== 206) return null;
    if (!response.body) return null;
    const out: Record<string, string> = {
      "Content-Type": response.headers.get("content-type") ?? contentTypeFor(key),
      "Accept-Ranges": "bytes",
    };
    const contentRange = response.headers.get("content-range");
    const contentLength = response.headers.get("content-length");
    if (contentRange) out["Content-Range"] = contentRange;
    if (contentLength) out["Content-Length"] = contentLength;
    return { status: response.status, headers: out, body: response.body };
  }

  async size(key: string): Promise<number | null> {
    try {
      const { head } = await this.sdk();
      const result = await head(key);
      return typeof result.size === "number" ? result.size : null;
    } catch {
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const { del } = await this.sdk();
      await del(key);
    } catch {
      /* already gone */
    }
  }

  async exists(key: string): Promise<boolean> {
    return (await this.size(key)) !== null;
  }

  url(key: string): string {
    return key;
  }
}

function makeDriver(): StorageDriver {
  const requested = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  if (requested === "blob") {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      console.warn("[storage] STORAGE_DRIVER=blob but BLOB_READ_WRITE_TOKEN is missing; using local disk.");
      return new LocalDiskDriver(process.env.STORAGE_DIR || "./storage");
    }
    return new VercelBlobDriver();
  }
  return new LocalDiskDriver(process.env.STORAGE_DIR || "./storage");
}

export const storage: StorageDriver = makeDriver();

export function parseRange(header: string | null, size: number): { start: number; end: number } | null {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  let start = rawStart ? parseInt(rawStart, 10) : 0;
  let end = rawEnd ? parseInt(rawEnd, 10) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  if (!rawStart && rawEnd) {
    start = Math.max(0, size - end);
    end = size - 1;
  }
  if (start >= size) return null;
  end = Math.min(end, size - 1);
  if (end < start) return null;
  return { start, end };
}
