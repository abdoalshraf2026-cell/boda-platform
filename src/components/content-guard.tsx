"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Deterrents for copying course material. Nothing here stops a phone camera
 * pointed at a screen; it removes the easy routes - the right-click menu,
 * selecting and copying text, dragging images out, save and print shortcuts -
 * and leaves a plain notice on a printout.
 *
 * Two deliberate exceptions: admin pages keep text selection and the right-click
 * menu because they are used for editing, and the certificate page keeps print
 * so a student can print the certificate he earned.
 */
const PRINT_ALLOWED = ["/certificates"];

function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || !element.tagName) return false;
  const tag = element.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return element.isContentEditable === true;
}

export function ContentGuard() {
  const pathname = usePathname() || "/";
  useEffect(() => {
    const admin = pathname.startsWith("/admin");
    const printAllowed = PRINT_ALLOWED.some((prefix) => pathname.startsWith(prefix));
    document.body.classList.add("boda-guard");
    if (admin) document.body.classList.add("boda-guard-admin");
    if (printAllowed) document.body.classList.add("boda-guard-print-ok");

    const block = (event: Event) => {
      event.preventDefault();
    };

    const onContextMenu = (event: MouseEvent) => {
      if (admin) return;
      event.preventDefault();
    };

    const onSelect = (event: Event) => {
      if (admin || isTypingTarget(event.target)) return;
      event.preventDefault();
    };

    const onDrag = (event: DragEvent) => {
      if (admin) return;
      event.preventDefault();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const withModifier = event.ctrlKey || event.metaKey;
      if (withModifier && key === "s") {
        event.preventDefault();
        return;
      }
      if (withModifier && key === "p") {
        if (printAllowed) return;
        event.preventDefault();
        return;
      }
      if (event.key === "PrintScreen") {
        // Browsers do not let a page read the clipboard without a prompt; this
        // only clears the clipboard copy some browsers make on the key press.
        event.preventDefault();
        try {
          void navigator.clipboard?.writeText(" ");
        } catch {
          /* ignore */
        }
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("selectstart", onSelect);
    document.addEventListener("dragstart", onDrag);
    document.addEventListener("copy", onSelect);
    document.addEventListener("cut", onSelect);
    document.addEventListener("keydown", onKeyDown);
    // The browser's own save/download menu on long-press in mobile Safari.
    void block;

    return () => {
      document.body.classList.remove("boda-guard", "boda-guard-admin", "boda-guard-print-ok");
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("selectstart", onSelect);
      document.removeEventListener("dragstart", onDrag);
      document.removeEventListener("copy", onSelect);
      document.removeEventListener("cut", onSelect);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pathname]);

  return null;
}
