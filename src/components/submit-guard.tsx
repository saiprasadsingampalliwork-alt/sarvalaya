"use client";

import { useEffect } from "react";

/**
 * How long after a form is sent a repeat of it is ignored: longer than a double tap, shorter than
 * reading an error and tapping again. By then the form's own button has locked if it is still busy.
 */
const REPEAT_MS = 400;

/**
 * Stops a form being sent twice by a double tap. Every form's button locks while it is sending,
 * but two taps in the same instant can both land before the page has redrawn; this catches the
 * second one, for every form on the site, before the page's own code sees it.
 */
export function SubmitGuard() {
  useEffect(() => {
    const sentAt = new WeakMap<HTMLFormElement, number>();
    const onSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const now = performance.now();
      const last = sentAt.get(form);
      if (last !== undefined && now - last < REPEAT_MS) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      sentAt.set(form, now);
    };
    // Capturing on window runs before React's own listener on the page.
    window.addEventListener("submit", onSubmit, true);
    return () => window.removeEventListener("submit", onSubmit, true);
  }, []);
  return null;
}
