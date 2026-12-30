export type ResolvedVideo =
  | { kind: "file"; src: string; external: boolean }
  | { kind: "embed"; src: string }
  | { kind: "none" };

function youtubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(url);
    if (match) return match[1];
  }
  return null;
}

function vimeoId(url: string): string | null {
  const match = /vimeo\.com\/(?:video\/)?(\d{5,})/.exec(url);
  return match ? match[1] : null;
}

export function resolveVideo(
  video: { id: string; provider: string; url: string | null; storageKey: string | null } | null | undefined
): ResolvedVideo {
  if (!video) return { kind: "none" };

  if (video.provider === "LOCAL") {
    if (!video.storageKey) return { kind: "none" };
    return { kind: "file", src: `/api/video/${video.id}`, external: false };
  }

  const url = (video.url ?? "").trim();
  if (!url) return { kind: "none" };

  const yt = youtubeId(url);
  if (yt) return { kind: "embed", src: `https://www.youtube-nocookie.com/embed/${yt}` };

  const vimeo = vimeoId(url);
  if (vimeo) return { kind: "embed", src: `https://player.vimeo.com/video/${vimeo}` };

  if (/^https?:\/\//i.test(url)) return { kind: "file", src: url, external: true };
  return { kind: "none" };
}

export function isSupportedVideoUrl(url: string): boolean {
  if (!/^https?:\/\/\S+$/i.test(url.trim())) return false;
  return true;
}
