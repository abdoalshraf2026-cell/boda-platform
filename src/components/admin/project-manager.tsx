"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert, Badge } from "@/components/ui";
import { apiRequest, uploadMediaImage } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";

type Project = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  track: string;
  briefAr: string;
  briefEn: string;
  tools: string;
  stepsAr: string;
  stepsEn: string;
  difficulty: string;
  expectedAr: string;
  expectedEn: string;
  imageKey: string | null;
  order: number;
  isPublished: boolean;
  isFeatured: boolean;
  authorName: string;
};

const TRACKS = ["html-css", "javascript", "python", "react", "mobile", "ai"];

export function ProjectManager({ projects, locale }: { projects: Project[]; locale: Locale }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [imageKey, setImageKey] = useState<Record<string, string | null>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  function notify(tone: "green" | "red", text: string) {
    setMessage({ tone, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function create(formData: FormData) {
    setBusy("create");
    const result = await apiRequest("/api/admin/projects", "POST", Object.fromEntries(formData));
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر إنشاء المشروع.", "Could not create the project."));
      return;
    }
    notify("green", pick(locale, "تم إنشاء المشروع.", "Project created."));
    router.refresh();
  }

  async function save(id: string, formData: FormData) {
    setBusy(id);
    const payload = { ...Object.fromEntries(formData), imageKey: imageKey[id] ?? undefined };
    const result = await apiRequest(`/api/admin/projects/${id}`, "PATCH", payload);
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحفظ.", "Save failed."));
      return;
    }
    notify("green", pick(locale, "تم الحفظ.", "Saved."));
    router.refresh();
  }

  async function patch(id: string, body: Record<string, unknown>, okText: string) {
    setBusy(`p-${id}`);
    const result = await apiRequest(`/api/projects/${id}`, "PATCH", body);
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر التحديث.", "Update failed."));
      return;
    }
    notify("green", okText);
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm(pick(locale, "حذف المشروع؟", "Delete this project?"))) return;
    setBusy(`del-${id}`);
    const result = await apiRequest(`/api/admin/projects/${id}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر الحذف.", "Delete failed."));
      return;
    }
    notify("green", pick(locale, "تم الحذف.", "Deleted."));
    router.refresh();
  }

  async function upload(id: string, file: File | undefined) {
    if (!file) return;
    setUploading(id);
    const result = await uploadMediaImage(file, "projects");
    setUploading(null);
    if (!result.ok || !result.url) {
      notify("red", pick(locale, "تعذر رفع الصورة.", "Image upload failed."));
      return;
    }
    setImageKey((current) => ({ ...current, [id]: result.url ?? null }));
    notify("green", pick(locale, "تم رفع الصورة، اضغط حفظ.", "Image uploaded, press save."));
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      {projects.map((project) => (
        <div key={project.id} className="card p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-white">
                  {pick(locale, project.titleAr, project.titleEn)}
                </span>
                <Badge tone="sky">{project.track}</Badge>
                {project.isPublished ? <Badge tone="green">{pick(locale, "منشور", "Published")}</Badge> : <Badge tone="amber">{pick(locale, "مسودة", "Draft")}</Badge>}
                {project.isFeatured ? <Badge tone="amber">{pick(locale, "مميّز", "Featured")}</Badge> : null}
              </div>
              {project.authorName ? (
                <p className="mt-1 text-[11px] text-silver/45">
                  {pick(locale, "بواسطة", "By")} {project.authorName}
                </p>
              ) : null}
              <p className="mt-1 text-[11px] text-silver/40" dir="ltr">
                /projects/{project.slug}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => setOpen(open === project.id ? null : project.id)} className="btn-ghost btn-sm">
                {open === project.id ? pick(locale, "إغلاق", "Close") : pick(locale, "تحرير", "Edit")}
              </button>
              <button type="button" onClick={() => void save(project.id, new FormData())} className="hidden" aria-hidden="true" />
              <button
                type="button"
                onClick={() =>
                  void patch(
                    project.id,
                    { isFeatured: !project.isFeatured },
                    project.isFeatured ? pick(locale, "تم إلغاء التمييز.", "Removed from featured.") : pick(locale, "تم التمييز.", "Featured.")
                  )
                }
                disabled={busy === `p-${project.id}`}
                className="btn-ghost btn-sm"
              >
                {project.isFeatured ? pick(locale, "إلغاء التمييز", "Unfeature") : pick(locale, "تمييز", "Feature")}
              </button>
              <button
                type="button"
                onClick={() =>
                  void patch(
                    project.id,
                    { isPublished: !project.isPublished },
                    project.isPublished ? pick(locale, "تم الإخفاء.", "Hidden.") : pick(locale, "تم النشر.", "Published.")
                  )
                }
                disabled={busy === `p-${project.id}`}
                className="btn-ghost btn-sm"
              >
                {project.isPublished ? pick(locale, "إخفاء", "Hide") : pick(locale, "نشر", "Publish")}
              </button>
              <button type="button" onClick={() => void remove(project.id)} className="btn-danger btn-sm">
                {pick(locale, "حذف", "Delete")}
              </button>
            </div>
          </div>

          {open === project.id ? (
            <form
              className="mt-4 space-y-3 border-t border-white/5 pt-4"
              onSubmit={(event) => {
                event.preventDefault();
                void save(project.id, new FormData(event.currentTarget));
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="titleAr" defaultValue={project.titleAr} className="input" placeholder={pick(locale, "الاسم (عربي)", "Title (Arabic)")} />
                <input name="titleEn" defaultValue={project.titleEn} className="input" dir="ltr" placeholder="Title (English)" />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <select name="track" defaultValue={project.track} className="input">
                  {TRACKS.map((track) => (
                    <option key={track} value={track}>
                      {track}
                    </option>
                  ))}
                </select>
                <select name="difficulty" defaultValue={project.difficulty} className="input">
                  <option value="BEGINNER">{pick(locale, "مبتدئ", "Beginner")}</option>
                  <option value="INTERMEDIATE">{pick(locale, "متوسط", "Intermediate")}</option>
                  <option value="ADVANCED">{pick(locale, "متقدم", "Advanced")}</option>
                </select>
                <label className="flex items-center gap-2 text-xs text-silver/70">
                  <input type="checkbox" name="isPublished" defaultChecked={project.isPublished} className="h-4 w-4 accent-electric" />
                  {pick(locale, "منشور", "Published")}
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <textarea name="briefAr" defaultValue={project.briefAr} rows={3} className="input" placeholder={pick(locale, "الوصف (عربي)", "Brief (Arabic)")} />
                <textarea name="briefEn" defaultValue={project.briefEn} rows={3} className="input" dir="ltr" placeholder="Brief (English)" />
              </div>
              <input name="tools" defaultValue={project.tools} className="input" placeholder={pick(locale, "الأدوات (مفصولة بفاصلة)", "Tools (comma separated)")} />
              <div className="grid gap-3 sm:grid-cols-2">
                <textarea name="stepsAr" defaultValue={project.stepsAr} rows={5} className="input" placeholder={pick(locale, "الخطوات (سطر لكل خطوة)", "Steps (one per line)")} />
                <textarea name="stepsEn" defaultValue={project.stepsEn} rows={5} className="input" dir="ltr" placeholder="Steps (one per line)" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="expectedAr" defaultValue={project.expectedAr} className="input" placeholder={pick(locale, "النتيجة المتوقعة (عربي)", "Expected result (Arabic)")} />
                <input name="expectedEn" defaultValue={project.expectedEn} className="input" dir="ltr" placeholder="Expected result (English)" />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={(element) => {
                    fileRefs.current[project.id] = element;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => void upload(project.id, event.target.files?.[0])}
                />
                <button type="button" onClick={() => fileRefs.current[project.id]?.click()} disabled={uploading === project.id} className="btn-ghost btn-sm">
                  {uploading === project.id ? "..." : pick(locale, "رفع صورة المشروع", "Upload project image")}
                </button>
                {imageKey[project.id] || project.imageKey ? (
                  <span className="text-[10px] text-emerald-300">{pick(locale, "صورة جاهزة", "Image ready")}</span>
                ) : null}
                <button type="submit" disabled={busy === project.id} className="btn-primary btn-sm">
                  {busy === project.id ? "..." : pick(locale, "حفظ", "Save")}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      ))}

      <form
        className="card space-y-3 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          void create(new FormData(form)).then(() => form.reset());
        }}
      >
        <p className="text-xs font-bold text-silver/70">{pick(locale, "مشروع جديد", "New project")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="titleAr" className="input" placeholder={pick(locale, "الاسم (عربي)", "Title (Arabic)")} />
          <input name="titleEn" className="input" dir="ltr" placeholder="Title (English)" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <select name="track" className="input">
            {TRACKS.map((track) => (
              <option key={track} value={track}>
                {track}
              </option>
            ))}
          </select>
          <select name="difficulty" className="input">
            <option value="BEGINNER">{pick(locale, "مبتدئ", "Beginner")}</option>
            <option value="INTERMEDIATE">{pick(locale, "متوسط", "Intermediate")}</option>
            <option value="ADVANCED">{pick(locale, "متقدم", "Advanced")}</option>
          </select>
          <label className="flex items-center gap-2 text-xs text-silver/70">
            <input type="checkbox" name="isPublished" className="h-4 w-4 accent-electric" />
            {pick(locale, "نشر", "Publish")}
          </label>
        </div>
        <textarea name="briefAr" rows={2} className="input" placeholder={pick(locale, "الوصف (عربي)", "Brief (Arabic)")} />
        <textarea name="stepsAr" rows={4} className="input" placeholder={pick(locale, "الخطوات (سطر لكل خطوة)", "Steps (one per line)")} />
        <input name="tools" className="input" placeholder={pick(locale, "الأدوات", "Tools")} />
        <button type="submit" disabled={busy === "create"} className="btn-primary btn-sm">
          {pick(locale, "+ إنشاء مشروع", "+ Create project")}
        </button>
      </form>
    </div>
  );
}
