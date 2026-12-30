"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert, Badge } from "@/components/ui";
import { apiRequest, formatBytes, readVideoDuration, uploadLessonVideo } from "@/lib/client-api";
import { formatClock, pick, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type AdminLesson = {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string | null;
  descriptionEn: string | null;
  order: number;
  durationSeconds: number;
  isPublished: boolean;
  isPreview: boolean;
  video: {
    id: string;
    provider: string;
    storageKey: string | null;
    url: string | null;
    sizeBytes: number | null;
    originalName: string | null;
  } | null;
};

export type AdminSection = {
  id: string;
  titleAr: string;
  titleEn: string;
  order: number;
  lessons: AdminLesson[];
};

export function SectionManager({
  courseId,
  sections,
  locale,
}: {
  courseId: string;
  sections: AdminSection[];
  locale: Locale;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);

  function notify(tone: "green" | "red", text: string) {
    setMessage({ tone, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function addSection(formData: FormData) {
    const titleAr = String(formData.get("titleAr") ?? "").trim();
    const titleEn = String(formData.get("titleEn") ?? "").trim();
    if (!titleAr && !titleEn) {
      notify("red", pick(locale, "اكتب عنوان القسم.", "Enter a section title."));
      return;
    }
    setBusy("add-section");
    const result = await apiRequest("/api/admin/sections", "POST", { courseId, titleAr, titleEn });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر إضافة القسم.", "Could not add the section."));
      return;
    }
    notify("green", pick(locale, "تمت إضافة القسم.", "Section added."));
    router.refresh();
  }

  async function saveSection(id: string, titleAr: string, titleEn: string) {
    setBusy(`section-${id}`);
    const result = await apiRequest(`/api/admin/sections/${id}`, "PATCH", { titleAr, titleEn });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر حفظ القسم.", "Could not save the section."));
      return;
    }
    setEditingSection(null);
    notify("green", pick(locale, "تم حفظ القسم.", "Section saved."));
    router.refresh();
  }

  async function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const ids = sections.map((section) => section.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy("reorder-sections");
    const result = await apiRequest("/api/admin/sections", "PUT", { courseId, ids });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر تغيير الترتيب.", "Could not reorder."));
      return;
    }
    router.refresh();
  }

  async function deleteSection(id: string, title: string) {
    const confirmed = window.confirm(
      pick(locale, `حذف القسم "${title}" وكل دروسه وفيديوهاته؟`, `Delete section "${title}" with all its lessons and videos?`)
    );
    if (!confirmed) return;
    setBusy(`delete-section-${id}`);
    const result = await apiRequest(`/api/admin/sections/${id}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر حذف القسم.", "Could not delete the section."));
      return;
    }
    notify("green", pick(locale, "تم حذف القسم.", "Section deleted."));
    router.refresh();
  }

  async function addLesson(sectionId: string, formData: FormData) {
    const titleAr = String(formData.get("titleAr") ?? "").trim();
    const titleEn = String(formData.get("titleEn") ?? "").trim();
    if (!titleAr && !titleEn) {
      notify("red", pick(locale, "اكتب عنوان الدرس.", "Enter a lesson title."));
      return;
    }
    setBusy(`add-lesson-${sectionId}`);
    const result = await apiRequest<{ lesson: AdminLesson }>("/api/admin/lessons", "POST", {
      sectionId,
      titleAr,
      titleEn,
    });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر إضافة الدرس.", "Could not add the lesson."));
      return;
    }
    setAddingTo(null);
    notify("green", pick(locale, "تمت إضافة الدرس. أضف الفيديو الآن.", "Lesson added. Now attach the video."));
    const lessonId = (result.data as { lesson?: { id?: string } }).lesson?.id;
    if (lessonId) setOpenLesson(lessonId);
    router.refresh();
  }

  async function moveLesson(section: AdminSection, index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= section.lessons.length) return;
    const ids = section.lessons.map((lesson) => lesson.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setBusy(`reorder-${section.id}`);
    const result = await apiRequest("/api/admin/lessons", "PUT", { sectionId: section.id, ids });
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر تغيير ترتيب الدروس.", "Could not reorder lessons."));
      return;
    }
    router.refresh();
  }

  async function deleteLesson(id: string, title: string) {
    const confirmed = window.confirm(
      pick(locale, `حذف الدرس "${title}" وفيديوه؟`, `Delete lesson "${title}" and its video?`)
    );
    if (!confirmed) return;
    setBusy(`delete-lesson-${id}`);
    const result = await apiRequest(`/api/admin/lessons/${id}`, "DELETE");
    setBusy(null);
    if (!result.ok) {
      notify("red", pick(locale, "تعذر حذف الدرس.", "Could not delete the lesson."));
      return;
    }
    notify("green", pick(locale, "تم حذف الدرس.", "Lesson deleted."));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {message ? <Alert tone={message.tone}>{message.text}</Alert> : null}

      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base">{pick(locale, "الأقسام والدروس", "Sections & lessons")}</h2>
          <p className="text-xs text-silver/50">
            {pick(
              locale,
              "رتّب الأقسام بالأسهم. كل قسم يحتوي دروس فيديو مرتبة.",
              "Reorder sections with the arrows. Each section holds ordered video lessons."
            )}
          </p>
        </div>
      </div>

      {sections.map((section, sectionIndex) => (
        <div key={section.id} className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-white/5 bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
            {editingSection === section.id ? (
              <SectionTitleForm
                section={section}
                locale={locale}
                busy={busy === `section-${section.id}`}
                onCancel={() => setEditingSection(null)}
                onSave={(ar, en) => void saveSection(section.id, ar, en)}
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric/15 text-xs font-bold text-electric-400">
                    {sectionIndex + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {pick(locale, section.titleAr, section.titleEn)}
                    </p>
                    <p className="text-[11px] text-silver/45">
                      {section.lessons.length} {pick(locale, "درس", "lessons")}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingSection(section.id)}
                    className="btn-ghost btn-sm"
                  >
                    {pick(locale, "تعديل الاسم", "Rename")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveSection(sectionIndex, -1)}
                    disabled={sectionIndex === 0 || busy === "reorder-sections"}
                    className="btn-ghost btn-sm px-2"
                    aria-label={pick(locale, "أعلى", "Up")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => void moveSection(sectionIndex, 1)}
                    disabled={sectionIndex === sections.length - 1 || busy === "reorder-sections"}
                    className="btn-ghost btn-sm px-2"
                    aria-label={pick(locale, "أسفل", "Down")}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteSection(section.id, section.titleAr)}
                    disabled={busy === `delete-section-${section.id}`}
                    className="btn-danger btn-sm"
                  >
                    {pick(locale, "حذف", "Delete")}
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="divide-y divide-white/5">
            {section.lessons.map((lesson, lessonIndex) => (
              <div key={lesson.id}>
                <div className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-5 shrink-0 text-center font-mono text-[11px] text-silver/35">
                      {lessonIndex + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm text-white">{pick(locale, lesson.titleAr, lesson.titleEn)}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {lesson.video ? (
                          <Badge tone={lesson.video.provider === "LOCAL" ? "green" : "sky"}>
                            {lesson.video.provider === "LOCAL"
                              ? pick(locale, "فيديو مرفوع", "Uploaded video")
                              : pick(locale, "رابط", "Link")}
                          </Badge>
                        ) : (
                          <Badge tone="red">{pick(locale, "بدون فيديو", "No video")}</Badge>
                        )}
                        {lesson.durationSeconds ? (
                          <span className="font-mono text-[10px] text-silver/40">
                            {formatClock(lesson.durationSeconds)}
                          </span>
                        ) : null}
                        {!lesson.isPublished ? (
                          <Badge tone="amber">{pick(locale, "مخفي", "Hidden")}</Badge>
                        ) : null}
                        {lesson.isPreview ? (
                          <Badge tone="blue">{pick(locale, "معاينة", "Preview")}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setOpenLesson(openLesson === lesson.id ? null : lesson.id)}
                      className="btn-ghost btn-sm"
                    >
                      {openLesson === lesson.id ? pick(locale, "إغلاق", "Close") : pick(locale, "تحرير", "Edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveLesson(section, lessonIndex, -1)}
                      disabled={lessonIndex === 0 || busy === `reorder-${section.id}`}
                      className="btn-ghost btn-sm px-2"
                      aria-label={pick(locale, "أعلى", "Up")}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => void moveLesson(section, lessonIndex, 1)}
                      disabled={lessonIndex === section.lessons.length - 1 || busy === `reorder-${section.id}`}
                      className="btn-ghost btn-sm px-2"
                      aria-label={pick(locale, "أسفل", "Down")}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteLesson(lesson.id, lesson.titleAr)}
                      disabled={busy === `delete-lesson-${lesson.id}`}
                      className="btn-danger btn-sm"
                    >
                      {pick(locale, "حذف", "Delete")}
                    </button>
                  </div>
                </div>

                {openLesson === lesson.id ? (
                  <LessonEditor
                    lesson={lesson}
                    locale={locale}
                    onDone={(tone, text) => {
                      notify(tone, text);
                      router.refresh();
                    }}
                  />
                ) : null}
              </div>
            ))}

            {section.lessons.length === 0 ? (
              <p className="px-4 py-4 text-xs text-silver/40">
                {pick(locale, "لا توجد دروس في هذا القسم بعد.", "No lessons in this section yet.")}
              </p>
            ) : null}
          </div>

          <div className="border-t border-white/5 p-3 sm:p-4">
            {addingTo === section.id ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void addLesson(section.id, new FormData(event.currentTarget));
                }}
                className="flex flex-col gap-2 sm:flex-row sm:items-end"
              >
                <div className="flex-1">
                  <label className="label">{pick(locale, "عنوان الدرس (عربي)", "Lesson title (Arabic)")}</label>
                  <input name="titleAr" className="input" placeholder="مثال: ما هي HTML؟" />
                </div>
                <div className="flex-1">
                  <label className="label">{pick(locale, "عنوان الدرس (إنجليزي)", "Lesson title (English)")}</label>
                  <input name="titleEn" className="input" dir="ltr" placeholder="e.g. What is HTML?" />
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={busy === `add-lesson-${section.id}`} className="btn-primary btn-sm">
                    {busy === `add-lesson-${section.id}`
                      ? "..."
                      : pick(locale, "إضافة", "Add")}
                  </button>
                  <button type="button" onClick={() => setAddingTo(null)} className="btn-ghost btn-sm">
                    {pick(locale, "إلغاء", "Cancel")}
                  </button>
                </div>
              </form>
            ) : (
              <button type="button" onClick={() => setAddingTo(section.id)} className="btn-ghost btn-sm">
                {pick(locale, "+ إضافة درس", "+ Add lesson")}
              </button>
            )}
          </div>
        </div>
      ))}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          void addSection(new FormData(form)).then(() => form.reset());
        }}
        className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="label">{pick(locale, "قسم جديد (عربي)", "New section (Arabic)")}</label>
          <input name="titleAr" className="input" placeholder="مثال: القسم الأول - مقدمة" />
        </div>
        <div className="flex-1">
          <label className="label">{pick(locale, "قسم جديد (إنجليزي)", "New section (English)")}</label>
          <input name="titleEn" className="input" dir="ltr" placeholder="e.g. Section 1 - Introduction" />
        </div>
        <button type="submit" disabled={busy === "add-section"} className="btn-primary">
          {busy === "add-section" ? "..." : pick(locale, "+ إضافة قسم", "+ Add section")}
        </button>
      </form>
    </div>
  );
}

function SectionTitleForm({
  section,
  locale,
  busy,
  onSave,
  onCancel,
}: {
  section: AdminSection;
  locale: Locale;
  busy: boolean;
  onSave: (ar: string, en: string) => void;
  onCancel: () => void;
}) {
  const [ar, setAr] = useState(section.titleAr);
  const [en, setEn] = useState(section.titleEn);
  return (
    <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label className="label">{pick(locale, "العنوان (عربي)", "Title (Arabic)")}</label>
        <input className="input" value={ar} onChange={(event) => setAr(event.target.value)} />
      </div>
      <div className="flex-1">
        <label className="label">{pick(locale, "العنوان (إنجليزي)", "Title (English)")}</label>
        <input className="input" dir="ltr" value={en} onChange={(event) => setEn(event.target.value)} />
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => onSave(ar, en)} disabled={busy} className="btn-primary btn-sm">
          {busy ? "..." : pick(locale, "حفظ", "Save")}
        </button>
        <button type="button" onClick={onCancel} className="btn-ghost btn-sm">
          {pick(locale, "إلغاء", "Cancel")}
        </button>
      </div>
    </div>
  );
}

function LessonEditor({
  lesson,
  locale,
  onDone,
}: {
  lesson: AdminLesson;
  locale: Locale;
  onDone: (tone: "green" | "red", text: string) => void;
}) {
  const [titleAr, setTitleAr] = useState(lesson.titleAr);
  const [titleEn, setTitleEn] = useState(lesson.titleEn);
  const [descriptionAr, setDescriptionAr] = useState(lesson.descriptionAr ?? "");
  const [descriptionEn, setDescriptionEn] = useState(lesson.descriptionEn ?? "");
  const [duration, setDuration] = useState(lesson.durationSeconds);
  const [isPublished, setIsPublished] = useState(lesson.isPublished);
  const [isPreview, setIsPreview] = useState(lesson.isPreview);
  const [link, setLink] = useState(lesson.video?.provider === "LINK" ? lesson.video.url ?? "" : "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function saveFields() {
    setSaving(true);
    setError(null);
    const result = await apiRequest(`/api/admin/lessons/${lesson.id}`, "PATCH", {
      titleAr,
      titleEn,
      descriptionAr,
      descriptionEn,
      durationSeconds: duration,
      isPublished,
      isPreview,
    });
    setSaving(false);
    if (!result.ok) {
      setError(pick(locale, "تعذر حفظ الدرس.", "Could not save the lesson."));
      return;
    }
    onDone("green", pick(locale, "تم حفظ الدرس.", "Lesson saved."));
  }

  async function onUpload(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setError(pick(locale, "اختر ملف فيديو (MP4 أو WebM أو MOV).", "Choose a video file (MP4, WebM or MOV)."));
      return;
    }
    setUploading(true);
    setProgress(0);
    setError(null);
    const measured = await readVideoDuration(file);
    const result = await uploadLessonVideo(file, setProgress);
    if (!result.ok || !result.key) {
      setUploading(false);
      setError(
        result.error === "file_too_large"
          ? pick(locale, "الملف أكبر من الحد المسموح (2 جيجابايت).", "File is larger than the 2 GB limit.")
          : pick(locale, "تعذر رفع الفيديو. تحقق من الاتصال وحاول مرة أخرى.", "Upload failed. Check the connection and retry.")
      );
      return;
    }
    const attach = await apiRequest("/api/admin/lessons", "PATCH", {
      lessonId: lesson.id,
      provider: "LOCAL",
      storageKey: result.key,
      sizeBytes: result.size,
      originalName: file.name,
      mimeType: file.type,
      durationSeconds: measured,
    });
    setUploading(false);
    if (!attach.ok) {
      setError(pick(locale, "تم الرفع لكن تعذر ربط الفيديو بالدرس.", "Uploaded but could not attach the video."));
      return;
    }
    if (measured) setDuration(measured);
    setLink("");
    onDone("green", pick(locale, "تم رفع الفيديو وربطه بالدرس.", "Video uploaded and attached."));
  }

  async function attachLink() {
    if (!link.trim()) {
      setError(pick(locale, "الصق رابط الفيديو أولاً.", "Paste the video link first."));
      return;
    }
    setSaving(true);
    setError(null);
    const result = await apiRequest("/api/admin/lessons", "PATCH", {
      lessonId: lesson.id,
      provider: "LINK",
      url: link.trim(),
      durationSeconds: duration,
    });
    setSaving(false);
    if (!result.ok) {
      setError(pick(locale, "رابط غير صالح. استخدم رابط MP4 مباشر أو YouTube/Vimeo.", "Invalid link. Use a direct MP4 or a YouTube/Vimeo URL."));
      return;
    }
    onDone("green", pick(locale, "تم ربط رابط الفيديو.", "Video link attached."));
  }

  return (
    <div className="space-y-4 border-t border-white/5 bg-ink-900/40 p-4">
      {error ? <Alert tone="red">{error}</Alert> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{pick(locale, "العنوان (عربي)", "Title (Arabic)")}</label>
          <input className="input" value={titleAr} onChange={(event) => setTitleAr(event.target.value)} />
        </div>
        <div>
          <label className="label">{pick(locale, "العنوان (إنجليزي)", "Title (English)")}</label>
          <input className="input" dir="ltr" value={titleEn} onChange={(event) => setTitleEn(event.target.value)} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">{pick(locale, "الشرح (عربي)", "Description (Arabic)")}</label>
          <textarea
            rows={3}
            className="input"
            value={descriptionAr}
            onChange={(event) => setDescriptionAr(event.target.value)}
          />
        </div>
        <div>
          <label className="label">{pick(locale, "الشرح (إنجليزي)", "Description (English)")}</label>
          <textarea
            rows={3}
            className="input"
            dir="ltr"
            value={descriptionEn}
            onChange={(event) => setDescriptionEn(event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">{pick(locale, "المدة (ثانية)", "Duration (seconds)")}</label>
          <input
            type="number"
            min={0}
            className="input"
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
          />
        </div>
        <label className="flex items-end gap-2 pb-3 text-sm text-silver/80">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(event) => setIsPublished(event.target.checked)}
            className="h-4 w-4 accent-electric"
          />
          {pick(locale, "ظاهر للطلاب", "Visible to students")}
        </label>
        <label className="flex items-end gap-2 pb-3 text-sm text-silver/80">
          <input
            type="checkbox"
            checked={isPreview}
            onChange={(event) => setIsPreview(event.target.checked)}
            className="h-4 w-4 accent-electric"
          />
          {pick(locale, "درس معاينة مجاني", "Free preview")}
        </label>
      </div>

      <button type="button" onClick={() => void saveFields()} disabled={saving} className="btn-primary btn-sm">
        {saving ? pick(locale, "جارٍ الحفظ...", "Saving...") : pick(locale, "حفظ بيانات الدرس", "Save lesson details")}
      </button>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="mb-3 text-xs font-bold text-silver/70">{pick(locale, "فيديو الدرس", "Lesson video")}</p>

        {lesson.video ? (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] text-silver/60">
            <Badge tone={lesson.video.provider === "LOCAL" ? "green" : "sky"}>
              {lesson.video.provider === "LOCAL" ? pick(locale, "مرفوع", "Uploaded") : pick(locale, "رابط خارجي", "External link")}
            </Badge>
            <span className="truncate" dir="ltr">
              {lesson.video.provider === "LOCAL" ? lesson.video.originalName : lesson.video.url}
            </span>
            {lesson.video.sizeBytes ? <span>{formatBytes(lesson.video.sizeBytes)}</span> : null}
          </div>
        ) : (
          <p className="mb-3 text-[11px] text-red-300">
            {pick(locale, "لا يوجد فيديو لهذا الدرس بعد.", "This lesson has no video yet.")}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) => void onUpload(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className={cn("btn-ghost btn-sm", uploading && "opacity-60")}
          >
            {uploading
              ? `${pick(locale, "جارٍ الرفع", "Uploading")} ${progress}%`
              : pick(locale, "رفع فيديو من الجهاز", "Upload video from device")}
          </button>
          <span className="text-[10px] text-silver/35">
            {pick(locale, "MP4 / WebM / MOV حتى 2 جيجابايت", "MP4 / WebM / MOV up to 2 GB")}
          </span>
        </div>

        {uploading ? (
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-electric transition-all" style={{ width: `${progress}%` }} />
          </div>
        ) : null}

        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            className="input flex-1"
            dir="ltr"
            placeholder="https://... (MP4 or YouTube/Vimeo link)"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
          <button type="button" onClick={() => void attachLink()} disabled={saving} className="btn-ghost btn-sm">
            {pick(locale, "ربط الرابط", "Attach link")}
          </button>
        </div>
      </div>
    </div>
  );
}
