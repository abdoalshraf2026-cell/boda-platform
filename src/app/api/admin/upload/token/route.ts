import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getApiUser } from "@/lib/session";
import { storage } from "@/lib/storage";

const LIMITS: Record<string, number> = {
  video: 2 * 1024 * 1024 * 1024,
  cover: 12 * 1024 * 1024,
  avatar: 6 * 1024 * 1024,
  project: 12 * 1024 * 1024,
  post: 12 * 1024 * 1024,
};

const FOLDERS: Record<string, string> = {
  video: "videos",
  cover: "covers",
  avatar: "avatars",
  project: "projects",
  post: "posts",
};

/**
 * Issues a short-lived client token so the browser can upload straight to
 * Vercel Blob. This is what avoids the 4.5 MB serverless request-body limit.
 */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const user = await getApiUser();
        if (!user) throw new Error("unauthenticated");

        const payload = clientPayload ? JSON.parse(clientPayload) : {};
        const target = String(payload.target ?? "video");
        const folder = FOLDERS[target] ?? "videos";

        // Admins may upload anything; a signed-in user may only set an avatar.
        if (user.role !== "ADMIN" && target !== "avatar") throw new Error("forbidden");
        if (!pathname.startsWith(`${folder}/`)) throw new Error("bad_path");

        const limit = LIMITS[target] ?? LIMITS.video;
        return {
          allowedContentTypes:
            target === "video"
              ? ["video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/ogg", "video/x-matroska"]
              : ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"],
          maximumSizeInBytes: limit,
          addRandomSuffix: false,
          allowOverwrite: false,
        };
      },
      onUploadCompleted: async () => {
        // Nothing to do: the client sends the blob URL back to the page.
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "upload_failed";
    const status = message === "unauthenticated" ? 401 : message === "forbidden" ? 403 : 400;
    return NextResponse.json({ ok: false, error: message }, { status });
  }
}

export async function GET() {
  return NextResponse.json({ mode: storage.kind });
}
