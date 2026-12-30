"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatClock, pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Watermark } from "@/components/watermark";

type Props = {
  src: string | null;
  poster?: string | null;
  lessonId: string;
  startAt: number;
  completed: boolean;
  locale: Locale;
  external?: boolean;
  watermark?: { name: string; email: string } | null;
};

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export function VideoPlayer({ src, poster, lessonId, startAt, completed, locale, external, watermark }: Props) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const currentRef = useRef(startAt || 0);
  const lastSavedRef = useRef(startAt || 0);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(startAt || 0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [rate, setRate] = useState(1);
  const [muted, setMuted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [speedOpen, setSpeedOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isCompleted, setIsCompleted] = useState(completed);
  const [message, setMessage] = useState<string | null>(null);

  const saveProgress = useCallback(
    async (position: number, complete = false, beacon = false) => {
      if (!src) return;
      if (!beacon && !complete && Math.abs(position - lastSavedRef.current) < 4) return;
      lastSavedRef.current = position;
      const payload = JSON.stringify({ lessonId, position, completed: complete });
      if (beacon && typeof navigator !== "undefined" && navigator.sendBeacon) {
        navigator.sendBeacon("/api/progress", new Blob([payload], { type: "application/json" }));
        return;
      }
      setSaveState("saving");
      try {
        const response = await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        });
        if (!response.ok) {
          setSaveState("error");
          return;
        }
        const data = await response.json();
        setSaveState("saved");
        if (complete && data.ok) {
          setIsCompleted(true);
          setMessage(
            pick(
              locale,
              `تم تسجيل إتمام الدرس · تقدمك ${data.percent}%`,
              `Lesson marked complete · ${data.percent}% of the course`
            )
          );
          router.refresh();
        }
        setTimeout(() => setSaveState("idle"), 2500);
      } catch {
        setSaveState("error");
      }
    },
    [lessonId, locale, router, src]
  );

  // Heartbeat: save the position while playing.
  useEffect(() => {
    if (!src) return;
    const timer = setInterval(() => {
      const video = videoRef.current;
      if (video && !video.paused && !video.ended) {
        void saveProgress(video.currentTime, false, false);
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [saveProgress, src]);

  // Save on page hide / navigation.
  useEffect(() => {
    if (!src) return;
    const handler = () => {
      const video = videoRef.current;
      if (video) void saveProgress(video.currentTime, false, true);
    };
    window.addEventListener("pagehide", handler);
    return () => window.removeEventListener("pagehide", handler);
  }, [saveProgress, src]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      const video = videoRef.current;
      if (video && !video.paused) {
        setControlsVisible(false);
        setSpeedOpen(false);
      }
    }, 2800);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => null);
    } else {
      video.pause();
    }
    showControls();
  }, [showControls]);

  const seekBy = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + delta));
    showControls();
  }, [showControls]);

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await shell.requestFullscreen();
      }
    } catch {
      const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
      video?.webkitEnterFullscreen?.();
    }
  }, []);

  const changeRate = (value: number) => {
    const video = videoRef.current;
    if (video) video.playbackRate = value;
    setRate(value);
    setSpeedOpen(false);
  };

  useEffect(() => {
    if (!src) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (event.key === " " || event.key.toLowerCase() === "k") {
        event.preventDefault();
        togglePlay();
      } else if (event.key === "ArrowRight") {
        seekBy(5);
      } else if (event.key === "ArrowLeft") {
        seekBy(-5);
      } else if (event.key.toLowerCase() === "f") {
        void toggleFullscreen();
      } else if (event.key.toLowerCase() === "m") {
        const video = videoRef.current;
        if (video) {
          video.muted = !video.muted;
          setMuted(video.muted);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seekBy, src, toggleFullscreen, togglePlay]);

  if (!src) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-ink-800 text-center">
        <p className="text-sm font-semibold text-white">
          {pick(locale, "لا يوجد فيديو لهذا الدرس بعد", "No video attached to this lesson yet")}
        </p>
        <p className="max-w-sm text-xs text-silver/50">
          {pick(
            locale,
            "أضف الفيديو من لوحة التحكم: الكورسات ← الدرس ← رفع فيديو.",
            "Add one from the admin area: Courses → lesson → upload video."
          )}
        </p>
      </div>
    );
  }

  const progressPercent = duration ? (current / duration) * 100 : 0;
  const bufferedPercent = duration ? (buffered / duration) * 100 : 0;

  return (
    <div className="w-full">
      <div
        ref={shellRef}
        dir="ltr"
        className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black"
        onMouseMove={showControls}
        onTouchStart={showControls}
      >
        <video
          ref={videoRef}
          src={src}
          poster={poster ?? undefined}
          preload="metadata"
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          controlsList="nodownload noplaybackrate noremoteplayback"
          onContextMenu={(event) => event.preventDefault()}
          crossOrigin={external ? undefined : "use-credentials"}
          className="h-full w-full bg-black object-contain"
          onClick={togglePlay}
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            setDuration(video.duration || 0);
            video.playbackRate = rate;
            if (startAt > 2 && startAt < (video.duration || 0) - 3) {
              video.currentTime = startAt;
              setResumeNotice(
                pick(
                  locale,
                  `تم الاستئناف من ${formatClock(startAt)}`,
                  `Resumed from ${formatClock(startAt)}`
                )
              );
              setTimeout(() => setResumeNotice(null), 4500);
            }
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            currentRef.current = video.currentTime;
            setCurrent(video.currentTime);
            if (video.buffered.length) {
              setBuffered(video.buffered.end(video.buffered.length - 1));
            }
          }}
          onPlay={() => {
            setPlaying(true);
            showControls();
          }}
          onPause={() => {
            setPlaying(false);
            setControlsVisible(true);
            void saveProgress(currentRef.current);
          }}
          onEnded={() => {
            setPlaying(false);
            void saveProgress(currentRef.current || duration, true);
          }}
          onError={() =>
            setMessage(
              pick(
                locale,
                "تعذر تشغيل الفيديو. تحقق من الملف أو الرابط.",
                "Could not play this video. Check the file or link."
              )
            )
          }
        >
          {pick(locale, "متصفحك لا يدعم تشغيل الفيديو.", "Your browser does not support video playback.")}
        </video>

        {watermark ? <Watermark name={watermark.name} email={watermark.email} /> : null}

        {!playing ? (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={pick(locale, "تشغيل", "Play")}
            className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/50 via-transparent to-black/20"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-electric/90 text-white shadow-glow transition hover:scale-105">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
          </button>
        ) : null}

        {resumeNotice ? (
          <div className="pointer-events-none absolute start-4 top-4 rounded-lg bg-ink-900/90 px-3 py-1.5 text-xs text-white shadow-lg">
            {resumeNotice}
          </div>
        ) : null}

        <div
          className={cn(
            "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pb-2.5 pt-8 transition-opacity duration-300",
            controlsVisible ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="relative mb-2 h-1.5 w-full">
            <div className="absolute inset-0 rounded-full bg-white/20" />
            <div
              className="absolute inset-y-0 start-0 rounded-full bg-white/30"
              style={{ width: `${bufferedPercent}%` }}
            />
            <div
              className="absolute inset-y-0 start-0 rounded-full bg-electric"
              style={{ width: `${progressPercent}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.1}
              value={current}
              aria-label={pick(locale, "موضع الفيديو", "Video position")}
              onChange={(event) => {
                const video = videoRef.current;
                const value = Number(event.target.value);
                if (video) video.currentTime = value;
                setCurrent(value);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
            />
          </div>

          <div className="flex items-center gap-2 text-white sm:gap-3">
            <button type="button" onClick={togglePlay} aria-label={pick(locale, "تشغيل/إيقاف", "Play/pause")} className="p-1">
              {playing ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <button type="button" onClick={() => seekBy(-10)} aria-label="-10" className="p-1 text-xs font-bold">
              −10
            </button>
            <button type="button" onClick={() => seekBy(10)} aria-label="+10" className="p-1 text-xs font-bold">
              +10
            </button>

            <span className="font-mono text-[11px] text-white/85">
              {formatClock(current)} / {formatClock(duration)}
            </span>

            <div className="flex-1" />

            {saveState === "saved" ? (
              <span className="hidden text-[10px] text-emerald-300 sm:inline">
                {pick(locale, "حُفظ التقدم", "Saved")}
              </span>
            ) : null}
            {saveState === "saving" ? (
              <span className="hidden text-[10px] text-white/50 sm:inline">...</span>
            ) : null}
            {saveState === "error" ? (
              <span className="text-[10px] text-red-300">{pick(locale, "لم يُحفظ", "Not saved")}</span>
            ) : null}

            <button
              type="button"
              onClick={() => {
                const video = videoRef.current;
                if (video) {
                  video.muted = !video.muted;
                  setMuted(video.muted);
                }
              }}
              aria-label={pick(locale, "كتم الصوت", "Mute")}
              className="p-1"
            >
              {muted ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H3v6h3l5 4zM16 9l4 6M20 9l-4 6" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" strokeLinecap="round" />
                </svg>
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setSpeedOpen((value) => !value)}
                className="rounded-md border border-white/25 px-2 py-0.5 font-mono text-[11px]"
                aria-haspopup="true"
                aria-expanded={speedOpen}
                aria-label={pick(locale, "سرعة التشغيل", "Playback speed")}
              >
                {rate}×
              </button>
              {speedOpen ? (
                <div className="absolute bottom-9 end-0 z-10 w-24 overflow-hidden rounded-lg border border-white/10 bg-ink-800 shadow-xl">
                  {RATES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => changeRate(value)}
                      className={cn(
                        "block w-full px-3 py-1.5 text-start font-mono text-[11px] transition hover:bg-white/10",
                        value === rate ? "text-electric-400" : "text-white/80"
                      )}
                    >
                      {value}×
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <button type="button" onClick={toggleFullscreen} aria-label={pick(locale, "ملء الشاشة", "Fullscreen")} className="p-1">
              {isFullscreen ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeLinecap="round" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void saveProgress(currentRef.current || duration, true)}
            disabled={isCompleted}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition",
              isCompleted
                ? "cursor-default border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "btn-primary"
            )}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {isCompleted
              ? pick(locale, "تم إتمام الدرس", "Lesson completed")
              : pick(locale, "تحديد الدرس كمكتمل", "Mark as complete")}
          </button>
        </div>
        <p className="text-[11px] text-silver/45">
          {pick(
            locale,
            "يُحفظ موضعك تلقائياً وتكمل من نفس النقطة في أي وقت.",
            "Your position is saved automatically and you resume from the same point."
          )}
        </p>
      </div>

      {message ? (
        <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-100">
          {message}
        </div>
      ) : null}
    </div>
  );
}
