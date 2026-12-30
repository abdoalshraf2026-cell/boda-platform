export type ApiResult<T = Record<string, unknown>> = {
  ok: boolean;
  status: number;
  data: T & { ok?: boolean; error?: string };
  error?: string;
};

export async function apiRequest<T = Record<string, unknown>>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET",
  body?: unknown
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await response.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
    return {
      ok: response.ok && data.ok !== false,
      status: response.status,
      data,
      error: data.error,
    };
  } catch {
    return { ok: false, status: 0, data: {} as T & { ok?: boolean; error?: string }, error: "network" };
  }
}

export type UploadResult = { ok: boolean; key?: string; size?: number; url?: string; error?: string };

/**
 * Lesson video upload, in pieces. A serverless request body is capped at about
 * 4.5 MB, so the file is cut into chunks and appended to one row; the same
 * path works whether or not the object store is available.
 */
export async function uploadLessonVideo(
  file: File,
  onProgress: (percent: number) => void
): Promise<UploadResult> {
  const CHUNK = 3 * 1024 * 1024;
  try {
    const started = await fetch("/api/admin/lesson-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: file.name, mimeType: file.type || "video/mp4", sizeBytes: file.size }),
    });
    const start = await started.json().catch(() => ({}));
    if (!started.ok || !start.ok) {
      return { ok: false, error: start.error === "file_too_large" ? "file_too_large" : "upload_failed" };
    }

    let sent = 0;
    for (let offset = 0, index = 0; offset < file.size; offset += CHUNK, index += 1) {
      const piece = file.slice(offset, Math.min(offset + CHUNK, file.size));
      const res = await fetch(`/api/admin/lesson-video/${start.mediaId}?index=${index}`, {
        method: "PUT",
        headers: { "Content-Type": "application/octet-stream" },
        body: piece,
      });
      if (!res.ok) {
        await fetch(`/api/admin/lesson-video/${start.mediaId}`, { method: "DELETE" }).catch(() => null);
        return { ok: false, error: res.status === 413 ? "file_too_large" : "upload_failed" };
      }
      sent += piece.size;
      onProgress(Math.min(99, Math.round((sent / file.size) * 100)));
    }

    const finished = await fetch(`/api/admin/lesson-video/${start.mediaId}`, { method: "POST" });
    const finish = await finished.json().catch(() => ({}));
    if (!finished.ok || !finish.ok) return { ok: false, error: "upload_failed" };

    onProgress(100);
    return { ok: true, key: finish.key, size: finish.size };
  } catch {
    return { ok: false, error: "upload_failed" };
  }
}

/** Uploads a file with real progress events (XHR, because fetch has no upload progress). */
export function uploadFile(
  file: File,
  target: "video" | "cover" | "avatar" | "project" | "post",
  onProgress: (percent: number) => void
): Promise<UploadResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.setRequestHeader("x-target", target);
    xhr.setRequestHeader("x-file-name", encodeURIComponent(file.name));
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        resolve({
          ok: xhr.status >= 200 && xhr.status < 300 && data.ok === true,
          key: data.key,
          size: data.size,
          url: data.url,
          error: data.error,
        });
      } catch {
        resolve({ ok: false, error: "bad_response" });
      }
    };
    xhr.onerror = () => resolve({ ok: false, error: "network" });
    xhr.ontimeout = () => resolve({ ok: false, error: "timeout" });
    xhr.send(file);
  });
}

/** Reads a video file's duration locally before uploading it. */
export function readVideoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    video.src = url;
  });
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export type UploadMode = "local" | "blob";
let cachedMode: UploadMode | null = null;

/** Which upload path the server is configured for (local disk or Vercel Blob). */
export async function uploadMode(): Promise<UploadMode> {
  if (cachedMode) return cachedMode;
  try {
    const response = await fetch("/api/upload-config", { cache: "no-store" });
    const data = await response.json();
    cachedMode = data?.mode === "blob" ? "blob" : "local";
  } catch {
    cachedMode = "local";
  }
  return cachedMode;
}

const FOLDERS: Record<string, string> = {
  video: "videos",
  cover: "covers",
  avatar: "avatars",
  project: "projects",
  post: "posts",
};

function blobPathname(target: string, fileName: string): string {
  const folder = FOLDERS[target] ?? "videos";
  const safe = fileName.replace(/[^A-Za-z0-9._-]+/g, "-").slice(-60) || "file";
  return `${folder}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
}

/**
 * Uploads a file to whichever storage driver the server uses. With Vercel Blob
 * the browser uploads straight to the bucket, which is what makes large videos
 * possible on serverless (no 4.5 MB request-body limit).
 */
export async function uploadAsset(
  file: File,
  target: "video" | "cover" | "avatar" | "project" | "post",
  onProgress: (percent: number) => void
): Promise<UploadResult> {
  const mode = await uploadMode();
  if (mode !== "blob") return uploadFile(file, target, onProgress);

  try {
    const { upload } = await import("@vercel/blob/client");
    const result = await upload(blobPathname(target, file.name), file, {
      access: "public",
      handleUploadUrl: "/api/admin/upload/token",
      clientPayload: JSON.stringify({ target }),
      multipart: file.size > 4 * 1024 * 1024,
      onUploadProgress: (event: { percentage: number }) => onProgress(Math.round(event.percentage)),
    });
    onProgress(100);
    return { ok: true, key: result.url, size: file.size, url: result.url };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    return { ok: false, error: message.includes("too large") ? "file_too_large" : "upload_failed" };
  }
}

/** Avatar upload for a signed-in user (works in both storage modes). */
export async function uploadAvatarAsset(
  file: File,
  onProgress: (percent: number) => void
): Promise<UploadResult> {
  const mode = await uploadMode();
  if (mode === "blob") return uploadAsset(file, "avatar", onProgress);

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/profile/avatar");
    xhr.setRequestHeader("x-file-name", encodeURIComponent(file.name));
    xhr.setRequestHeader("Content-Type", file.type || "image/jpeg");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        resolve({ ok: xhr.status >= 200 && xhr.status < 300 && data.ok === true, key: data.key, url: data.url, error: data.error });
      } catch {
        resolve({ ok: false, error: "bad_response" });
      }
    };
    xhr.onerror = () => resolve({ ok: false, error: "network" });
    xhr.send(file);
  });
}

/**
 * Uploads an image into the media table (not the object store) and returns the
 * URL to store on the record: /api/media-file/<id>. The object store is for
 * videos only, so images keep working even when it is unavailable.
 */
export async function uploadMediaImage(
  file: File,
  folder = "general"
): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const body = new FormData();
    body.append("file", file);
    body.append("folder", folder);
    const response = await fetch("/api/admin/media", { method: "POST", body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok !== true || !data.item?.id) {
      return { ok: false, error: data.error ?? "upload_failed" };
    }
    return { ok: true, url: `/api/media-file/${data.item.id}` };
  } catch {
    return { ok: false, error: "network" };
  }
}
