import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  as = "div",
}: {
  className?: string;
  children: ReactNode;
  as?: "div" | "section" | "article" | "li";
}) {
  const Tag = as;
  return <Tag className={cn("card", className)}>{children}</Tag>;
}

const TONES: Record<string, string> = {
  neutral: "border-white/10 bg-white/5 text-silver/80",
  blue: "border-electric/40 bg-electric/10 text-electric-400",
  sky: "border-sky/40 bg-sky/10 text-sky-400",
  green: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  red: "border-red-500/40 bg-red-500/10 text-red-300",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof TONES | string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        TONES[tone] ?? TONES.neutral,
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  className,
  showLabel = false,
  label,
}: {
  value: number;
  className?: string;
  showLabel?: boolean;
  label?: string;
}) {
  const safe = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className={cn("w-full", className)}>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-valuenow={safe}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "progress"}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-electric to-sky transition-all duration-500"
          style={{ width: `${safe}%` }}
        />
      </div>
      {showLabel ? <p className="mt-1 text-[11px] text-silver/60">{safe}%</p> : null}
    </div>
  );
}

export function Alert({
  tone = "blue",
  children,
  className,
}: {
  tone?: "blue" | "green" | "red" | "amber";
  children: ReactNode;
  className?: string;
}) {
  const map = {
    blue: "border-electric/30 bg-electric/10 text-silver",
    green: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
    red: "border-red-500/30 bg-red-500/10 text-red-100",
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-100",
  } as const;
  return (
    <div className={cn("rounded-xl border px-4 py-3 text-sm", map[tone], className)} role="status">
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  text,
  action,
  align = "start",
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  action?: ReactNode;
  align?: "start" | "center";
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center"
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-sky">{eyebrow}</p>
        ) : null}
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        {text ? <p className="mt-3 text-sm leading-7 text-silver/65 sm:text-base">{text}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-electric/30 bg-electric/10 text-electric-400">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 6h16M4 12h10M4 18h7" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="text-lg text-white">{title}</h3>
      {text ? <p className="max-w-md text-sm text-silver/60">{text}</p> : null}
      {action}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4 sm:p-5">
      <p className="text-xs font-semibold text-silver/55">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-white">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-silver/45">{hint}</p> : null}
    </div>
  );
}

export function BrandLogo({ size = 44, className, src }: { size?: number; className?: string; src?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || "/brand/logo-512.png"}
      alt="BODA SOFTWARE SOLUTIONS"
      width={size}
      height={size}
      className={cn("shrink-0 rounded-full", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function TelegramIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M21.9 4.3 19 19.1c-.2 1-.8 1.2-1.6.8l-4.4-3.3-2.1 2c-.2.2-.4.4-.9.4l.3-4.5 8.2-7.4c.4-.3-.1-.5-.6-.2L7.7 12.3 3.4 11c-1-.3-1-1 .2-1.4l16.6-6.4c.8-.3 1.5.2 1.7 1.1Z" />
    </svg>
  );
}
