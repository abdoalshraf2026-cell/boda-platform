"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, Card } from "@/components/ui";
import { apiRequest } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

type CourseOption = { id: string; titleAr: string; titleEn: string };

/** Publish form for a student project: cover, title, description, link, course. */
export function ProjectSubmit({
  locale,
  courses,
  signedIn,
}: {
  locale: Locale;
  courses: CourseOption[];
  signedIn: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageKey, setImageKey] = useState("");
  const [preview, setPreview] = useState("");
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);

  if (!signedIn) {
    return (
      <Card className="mb-8 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">
            {pick(locale, "عندك مشروع؟ اعرضه على المنصة", "Got a project? Show it here")}
          </p>
          <p className="mt-1 text-xs leading-6 text-silver/55">
            {pick(
              locale,
              "أي طالب مسجّل يقدر ينشر مشروعه: صورة، وصف، ولينك تجربة. بيظهر فورًا على الصفحة.",
              "Any signed-in student can publish a project: a cover, a description and a live link. It appears right away."
            )}
          </p>
        </div>
        <Link href="/login?next=/projects" className="btn-primary btn-sm shrink-0">
          {pick(locale, "سجّل الدخول وانشر مشروعك", "Sign in to publish")}
        </Link>
      </Card>
    );
  }

  async function uploadCover(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/projects/cover", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.ok) {
        setImageKey(String(data.key ?? ""));
        setPreview(URL.createObjectURL(file));
      } else {
        setMessage({
          tone: "red",
          text:
            data.error === "file_too_large"
              ? pick(locale, "الصورة أكبر من 12 ميجا.", "The image is over 12MB.")
              : pick(locale, "تعذر رفع الصورة.", "Image upload failed."),
        });
      }
    } catch {
      setMessage({ tone: "red", text: pick(locale, "تعذر رفع الصورة.", "Image upload failed.") });
    }
    setUploading(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const titleAr = String(data.get("titleAr") ?? "").trim();
    const briefAr = String(data.get("briefAr") ?? "").trim();
    if (titleAr.length < 3 || briefAr.length < 10) {
      setMessage({
        tone: "red",
        text: pick(locale, "اكتب اسم المشروع ووصفًا قصيرًا على الأقل.", "Add a project name and a short description."),
      });
      return;
    }
    setBusy(true);
    const result = await apiRequest("/api/projects", "POST", {
      titleAr,
      briefAr,
      linkUrl: String(data.get("linkUrl") ?? "").trim(),
      courseId: String(data.get("courseId") ?? ""),
      imageKey,
    });
    setBusy(false);
    if (!result.ok) {
      setMessage({
        tone: "red",
        text:
          result.error === "daily_limit"
            ? pick(locale, "وصلت الحد اليومي: 3 مشاريع في اليوم.", "Daily limit reached: 3 projects a day.")
            : pick(locale, "تعذر نشر المشروع، جرّب تاني.", "Could not publish the project, try again."),
      });
      return;
    }
    form.reset();
    setImageKey("");
    setPreview("");
    setOpen(false);
    setMessage({
      tone: "green",
      text: pick(locale, "تم نشر مشروعك، وهو ظاهر الآن تحت.", "Your project is published and shows below."),
    });
    router.refresh();
  }

  return (
    <Card className="mb-8 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">
            {pick(locale, "انشر مشروعك", "Publish your project")}
          </p>
          <p className="mt-1 text-xs leading-6 text-silver/55">
            {pick(
              locale,
              "ورّي الناس اللي بنيته. الصورة والوصف واللينك، ويظهر فورًا في صفحة المشاريع والرئيسية.",
              "Show what you built. Cover, description and link, live on this page and on the home page."
            )}
          </p>
        </div>
        <button type="button" onClick={() => setOpen(!open)} className="btn-primary btn-sm shrink-0">
          {open ? pick(locale, "إغلاق", "Close") : pick(locale, "+ مشروع جديد", "+ New project")}
        </button>
      </div>

      {message ? (
        <div className="mt-4">
          <Alert tone={message.tone}>{message.text}</Alert>
        </div>
      ) : null}

      {open ? (
        <form className="mt-4 space-y-3 border-t border-white/5 pt-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="project-title">
                {pick(locale, "اسم المشروع", "Project name")}
              </label>
              <input id="project-title" name="titleAr" className="input" maxLength={120} required />
            </div>
            <div>
              <label className="label" htmlFor="project-link">
                {pick(locale, "لينك المشروع (اختياري)", "Project link (optional)")}
              </label>
              <input id="project-link" name="linkUrl" className="input" dir="ltr" placeholder="https://" />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="project-brief">
              {pick(locale, "الوصف", "Description")}
            </label>
            <textarea
              id="project-brief"
              name="briefAr"
              rows={4}
              maxLength={1200}
              className="input"
              placeholder={pick(locale, "إيه اللي عملته، وبإيه، وإيه أصعب حاجة فيه.", "What you built, with what, and the hardest part.")}
              required
            />
          </div>

          {courses.length ? (
            <div>
              <label className="label" htmlFor="project-course">
                {pick(locale, "الكورس اللي اتبنى فيه (اختياري)", "Course it was built in (optional)")}
              </label>
              <select id="project-course" name="courseId" className="input" defaultValue="">
                <option value="">{pick(locale, "بدون", "None")}</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {pick(locale, course.titleAr, course.titleEn)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-ghost btn-sm cursor-pointer">
              {uploading
                ? pick(locale, "جارٍ الرفع...", "Uploading...")
                : imageKey
                  ? pick(locale, "تم رفع الصورة", "Cover ready")
                  : pick(locale, "صورة المشروع", "Project cover")}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => void uploadCover(event.target.files?.[0])}
              />
            </label>
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-14 w-24 rounded-lg border border-white/10 object-cover" />
            ) : (
              <span className="text-[11px] text-silver/40">
                {pick(locale, "اختياري، بس بتفرق كتير.", "Optional, but it makes a difference.")}
              </span>
            )}
          </div>

          <button type="submit" disabled={busy || uploading} className="btn-primary btn-sm">
            {busy ? pick(locale, "جارٍ النشر...", "Publishing...") : pick(locale, "انشر المشروع", "Publish project")}
          </button>
        </form>
      ) : null}
    </Card>
  );
}
