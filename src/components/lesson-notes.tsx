"use client";

import { useState } from "react";
import { pick, type Locale } from "@/lib/i18n";

export function LessonNotes({
  lessonId,
  initialBody,
  locale,
}: {
  lessonId: string;
  initialBody: string;
  locale: Locale;
}) {
  const [body, setBody] = useState(initialBody);
  const [savedBody, setSavedBody] = useState(initialBody);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save() {
    setState("saving");
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, body }),
      });
      if (!response.ok) {
        setState("error");
        return;
      }
      setSavedBody(body);
      setState("saved");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("error");
    }
  }

  return (
    <div>
      <label className="label" htmlFor="lesson-note">
        {pick(locale, "ملاحظاتي على الدرس", "My notes on this lesson")}
      </label>
      <textarea
        id="lesson-note"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={5}
        className="input resize-y leading-7"
        placeholder={pick(
          locale,
          "اكتب هنا ما فهمته، أو كود تريد تذكره لاحقاً...",
          "Write what you understood, or code you want to remember..."
        )}
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={state === "saving" || body === savedBody}
          className="btn-primary btn-sm"
        >
          {state === "saving"
            ? pick(locale, "جارٍ الحفظ...", "Saving...")
            : pick(locale, "حفظ الملاحظة", "Save note")}
        </button>
        {state === "saved" ? (
          <span className="text-xs text-emerald-300">{pick(locale, "تم حفظ الملاحظة.", "Note saved.")}</span>
        ) : null}
        {state === "error" ? (
          <span className="text-xs text-red-300">
            {pick(locale, "تعذر الحفظ. حاول مرة أخرى.", "Could not save. Try again.")}
          </span>
        ) : null}
        {savedBody && state === "idle" ? (
          <span className="text-[11px] text-silver/40">
            {pick(locale, "ملاحظتك محفوظة وخاصة بك وحدك.", "Your note is private to your account.")}
          </span>
        ) : null}
      </div>
    </div>
  );
}
