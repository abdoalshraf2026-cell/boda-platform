"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Alert } from "@/components/ui";
import { apiRequest, formatBytes, uploadMediaImage } from "@/lib/client-api";
import { pick, type Locale } from "@/lib/i18n";
import { assetUrl } from "@/lib/assets";

type Category = { id: string; nameAr: string; nameEn: string };

type CourseValues = {
  id?: string;
  slug?: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  descriptionAr: string;
  descriptionEn: string;
  categoryId: string;
  level: string;
  instructorName: string;
  instructorTitle: string;
  instructorBio: string;
  durationMinutes: number;
  priceEgp: number;
  payWallet: string;
  payTelegram: string;
  passScore: number;
  certificateEnabled: boolean;
  isPublished: boolean;
  coverKey: string | null;
};

const EMPTY: CourseValues = {
  titleAr: "",
  titleEn: "",
  summaryAr: "",
  summaryEn: "",
  descriptionAr: "",
  descriptionEn: "",
  categoryId: "",
  level: "BEGINNER",
  instructorName: "BODA SOFTWARE SOLUTIONS",
  instructorTitle: "",
  instructorBio: "",
  durationMinutes: 0,
  priceEgp: 0,
  payWallet: "",
  payTelegram: "",
  passScore: 70,
  certificateEnabled: true,
  isPublished: false,
  coverKey: null,
};

export function CourseSettingsForm({
  mode,
  initial,
  categories,
  locale,
}: {
  mode: "create" | "edit";
  initial?: Partial<CourseValues>;
  categories: Category[];
  locale: Locale;
}) {
  const router = useRouter();
  const [values, setValues] = useState<CourseValues>({ ...EMPTY, ...initial });
  const [state, setState] = useState<{ tone: "green" | "red"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState<{ id: string; name: string; url: string }[]>([]);
  const [libraryBusy, setLibraryBusy] = useState(false);

  async function openLibrary() {
    setLibraryOpen(true);
    setLibraryBusy(true);
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      setLibraryItems(
        Array.isArray(data.items)
          ? data.items.map((item: { id: string; name: string; url?: string | null }) => ({
              id: item.id,
              name: item.name,
              url: item.url ?? `/api/media-file/${item.id}`,
            }))
          : []
      );
    } catch {
      setLibraryItems([]);
    }
    setLibraryBusy(false);
  }

  function set<K extends keyof CourseValues>(key: K, value: CourseValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function onPickCover(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setState(null);
    setProgress(50);
    const result = await uploadMediaImage(file, "covers");
    setProgress(100);
    setUploading(false);
    if (!result.ok || !result.url) {
      setState({
        tone: "red",
        text:
          result.error === "file_too_large"
            ? pick(locale, "الصورة أكبر من 12 ميجابايت.", "Image is larger than 12 MB.")
            : pick(locale, "تعذر رفع صورة الغلاف.", "Could not upload the cover image."),
      });
      return;
    }
    set("coverKey", result.url);
    setState({ tone: "green", text: pick(locale, "تم رفع الغلاف.", "Cover uploaded.") });
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);

    const payload = {
      ...values,
      priceCents: Math.max(0, Math.round(Number(values.priceEgp || 0) * 100)),
    };
    const result =
      mode === "create"
        ? await apiRequest<{ course: { id: string } }>("/api/admin/courses", "POST", payload)
        : await apiRequest(`/api/admin/courses/${values.id}`, "PATCH", payload);
    setBusy(false);

    if (!result.ok) {
      setState({
        tone: "red",
        text:
          result.error === "title_required"
            ? pick(locale, "اكتب اسم الكورس بالعربية أو الإنجليزية.", "Enter the course name in Arabic or English.")
            : pick(locale, "تعذر الحفظ. راجع البيانات وحاول مرة أخرى.", "Could not save. Check the fields and try again."),
      });
      return;
    }

    setState({ tone: "green", text: pick(locale, "تم الحفظ بنجاح.", "Saved successfully.") });
    if (mode === "create") {
      const id = (result.data as { course?: { id?: string } }).course?.id;
      if (id) {
        router.push(`/admin/courses/${id}`);
        return;
      }
    }
    router.refresh();
  }

  async function remove() {
    if (!values.id) return;
    const confirmed = window.confirm(
      pick(
        locale,
        "حذف هذا الكورس وكل محتواه نهائياً؟",
        "Delete this course and all of its content permanently?"
      )
    );
    if (!confirmed) return;
    setBusy(true);
    const result = await apiRequest(`/api/admin/courses/${values.id}`, "DELETE");
    setBusy(false);
    if (result.ok) {
      router.push("/admin/courses");
      router.refresh();
    } else {
      setState({ tone: "red", text: pick(locale, "تعذر الحذف.", "Delete failed.") });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {state ? <Alert tone={state.tone}>{state.text}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="titleAr">
            {pick(locale, "اسم الكورس (عربي)", "Course name (Arabic)")}
          </label>
          <input
            id="titleAr"
            className="input"
            value={values.titleAr}
            onChange={(event) => set("titleAr", event.target.value)}
            placeholder="مثال: مقدمة في HTML"
          />
        </div>
        <div>
          <label className="label" htmlFor="titleEn">
            {pick(locale, "اسم الكورس (إنجليزي)", "Course name (English)")}
          </label>
          <input
            id="titleEn"
            className="input"
            dir="ltr"
            value={values.titleEn}
            onChange={(event) => set("titleEn", event.target.value)}
            placeholder="e.g. Introduction to HTML"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="categoryId">
            {pick(locale, "المسار", "Track")}
          </label>
          <select
            id="categoryId"
            className="input"
            value={values.categoryId}
            onChange={(event) => set("categoryId", event.target.value)}
          >
            <option value="">{pick(locale, "بدون مسار", "No track")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {pick(locale, category.nameAr, category.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="level">
            {pick(locale, "المستوى", "Level")}
          </label>
          <select
            id="level"
            className="input"
            value={values.level}
            onChange={(event) => set("level", event.target.value)}
          >
            <option value="BEGINNER">{pick(locale, "مبتدئ", "Beginner")}</option>
            <option value="INTERMEDIATE">{pick(locale, "متوسط", "Intermediate")}</option>
            <option value="ADVANCED">{pick(locale, "متقدم", "Advanced")}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="durationMinutes">
            {pick(locale, "المدة (دقائق)", "Duration (minutes)")}
          </label>
          <input
            id="durationMinutes"
            type="number"
            min={0}
            className="input"
            value={values.durationMinutes}
            onChange={(event) => set("durationMinutes", Number(event.target.value))}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
        <p className="text-sm font-semibold text-white">{pick(locale, "السعر والدفع", "Price and payment")}</p>
        <p className="mt-1 text-[11px] leading-5 text-silver/45">
          {pick(
            locale,
            "0 = الكورس مجاني. أي رقم تاني بيفتح صفحة دفع بتحويل على المحفظة، وكل طالب بتفتحه بإيدك من صفحة طلبات الفتح.",
            "0 = free course. Any other number turns on the wallet-transfer page, and you unlock each student by hand from the requests page."
          )}
        </p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="priceEgp">
              {pick(locale, "السعر (جنيه)", "Price (EGP)")}
            </label>
            <input
              id="priceEgp"
              type="number"
              min={0}
              step={1}
              className="input"
              value={values.priceEgp}
              onChange={(event) => set("priceEgp", Number(event.target.value))}
            />
          </div>
          <div>
            <label className="label" htmlFor="payWallet">
              {pick(locale, "رقم المحفظة", "Wallet number")}
            </label>
            <input
              id="payWallet"
              className="input"
              dir="ltr"
              value={values.payWallet}
              onChange={(event) => set("payWallet", event.target.value)}
              placeholder="01147915795"
            />
          </div>
          <div>
            <label className="label" htmlFor="payTelegram">
              {pick(locale, "تيليجرام", "Telegram")}
            </label>
            <input
              id="payTelegram"
              className="input"
              dir="ltr"
              value={values.payTelegram}
              onChange={(event) => set("payTelegram", event.target.value)}
              placeholder="Abdo_ai22"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="summaryAr">
            {pick(locale, "وصف مختصر (عربي)", "Short summary (Arabic)")}
          </label>
          <textarea
            id="summaryAr"
            rows={3}
            className="input"
            value={values.summaryAr}
            onChange={(event) => set("summaryAr", event.target.value)}
            placeholder="سطر أو سطران يظهران في كارت الكورس."
          />
        </div>
        <div>
          <label className="label" htmlFor="summaryEn">
            {pick(locale, "وصف مختصر (إنجليزي)", "Short summary (English)")}
          </label>
          <textarea
            id="summaryEn"
            rows={3}
            className="input"
            dir="ltr"
            value={values.summaryEn}
            onChange={(event) => set("summaryEn", event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="descriptionAr">
            {pick(locale, "وصف تفصيلي (عربي)", "Full description (Arabic)")}
          </label>
          <textarea
            id="descriptionAr"
            rows={6}
            className="input leading-7"
            value={values.descriptionAr}
            onChange={(event) => set("descriptionAr", event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="descriptionEn">
            {pick(locale, "وصف تفصيلي (إنجليزي)", "Full description (English)")}
          </label>
          <textarea
            id="descriptionEn"
            rows={6}
            className="input leading-7"
            dir="ltr"
            value={values.descriptionEn}
            onChange={(event) => set("descriptionEn", event.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="instructorName">
            {pick(locale, "المدرب", "Instructor")}
          </label>
          <input
            id="instructorName"
            className="input"
            value={values.instructorName}
            onChange={(event) => set("instructorName", event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="instructorTitle">
            {pick(locale, "المسمى", "Instructor title")}
          </label>
          <input
            id="instructorTitle"
            className="input"
            value={values.instructorTitle}
            onChange={(event) => set("instructorTitle", event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="passScore">
            {pick(locale, "درجة النجاح %", "Pass mark %")}
          </label>
          <input
            id="passScore"
            type="number"
            min={0}
            max={100}
            className="input"
            value={values.passScore}
            onChange={(event) => set("passScore", Number(event.target.value))}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="instructorBio">
          {pick(locale, "نبذة عن المدرب", "Instructor bio")}
        </label>
        <textarea
          id="instructorBio"
          rows={2}
          className="input"
          value={values.instructorBio}
          onChange={(event) => set("instructorBio", event.target.value)}
        />
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <p className="label">{pick(locale, "صورة الغلاف", "Cover image")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="h-24 w-40 overflow-hidden rounded-lg border border-white/10 bg-ink-800">
            {values.coverKey ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(values.coverKey)} alt="cover" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-[11px] text-silver/35">
                {pick(locale, "لا يوجد غلاف", "No cover")}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => void onPickCover(event.target.files?.[0])}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="btn-ghost btn-sm"
              >
                {uploading ? `${progress}%` : pick(locale, "رفع صورة", "Upload image")}
              </button>
              <button type="button" onClick={() => void openLibrary()} className="btn-ghost btn-sm">
                {pick(locale, "من المكتبة", "From the library")}
              </button>
              {values.coverKey ? (
                <button type="button" onClick={() => set("coverKey", null)} className="btn-ghost btn-sm">
                  {pick(locale, "إزالة", "Remove")}
                </button>
              ) : null}
            </div>
            {uploading ? (
              <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/10">
                <div className="h-full bg-electric transition-all" style={{ width: `${progress}%` }} />
              </div>
            ) : null}
            <p className="text-[10px] text-silver/40">
              {pick(locale, "JPG أو PNG، حتى 12 ميجابايت. مقاس مفضل 1280×720.", "JPG or PNG up to 12 MB. Preferred 1280×720.")}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <label className="flex items-center gap-2 text-sm text-silver/80">
          <input
            type="checkbox"
            checked={values.isPublished}
            onChange={(event) => set("isPublished", event.target.checked)}
            className="h-4 w-4 accent-electric"
          />
          {pick(locale, "منشور للطلاب", "Published")}
        </label>
        <label className="flex items-center gap-2 text-sm text-silver/80">
          <input
            type="checkbox"
            checked={values.certificateEnabled}
            onChange={(event) => set("certificateEnabled", event.target.checked)}
            className="h-4 w-4 accent-electric"
          />
          {pick(locale, "شهادة عند الإكمال", "Certificate on completion")}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
        <button type="submit" disabled={busy || uploading} className="btn-primary">
          {busy
            ? pick(locale, "جارٍ الحفظ...", "Saving...")
            : mode === "create"
              ? pick(locale, "إنشاء الكورس", "Create course")
              : pick(locale, "حفظ التغييرات", "Save changes")}
        </button>
        {mode === "edit" ? (
          <button type="button" onClick={remove} disabled={busy} className="btn-danger">
            {pick(locale, "حذف الكورس", "Delete course")}
          </button>
        ) : null}
        {values.slug ? (
          <span className="text-[11px] text-silver/40" dir="ltr">
            /courses/{values.slug}
          </span>
        ) : null}
      </div>
      {libraryOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/80 p-3 backdrop-blur-sm sm:items-center">
          <div className="glass max-h-[80vh] w-full max-w-lg overflow-hidden p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">
                {pick(locale, "مكتبة الوسائط", "Media library")}
              </p>
              <button type="button" onClick={() => setLibraryOpen(false)} className="btn-ghost btn-sm">
                {pick(locale, "إغلاق", "Close")}
              </button>
            </div>
            {libraryBusy ? (
              <p className="py-6 text-center text-xs text-silver/50">{pick(locale, "جارٍ التحميل...", "Loading...")}</p>
            ) : libraryItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-silver/50">
                {pick(locale, "المكتبة فاضية. ارفع صورة من صفحة الوسائط.", "The library is empty. Upload one from the Media page.")}
              </p>
            ) : (
              <ul className="grid max-h-[60vh] grid-cols-3 gap-2 overflow-y-auto">
                {libraryItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        set("coverKey", item.url);
                        setLibraryOpen(false);
                      }}
                      className="block w-full overflow-hidden rounded-lg border border-white/10 transition hover:border-electric/60"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.url} alt={item.name} className="aspect-square w-full object-cover" loading="lazy" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </form>
  );
}
