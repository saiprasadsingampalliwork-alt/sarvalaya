"use client";

import { useEffect, useRef, useState } from "react";

const LEAVE_QUESTION = "You have changes on this page that aren’t saved. Leave without saving?";

/**
 * For the staff panel's editing forms:
 * - warns before leaving with unsaved changes (closing or reloading the tab, or following a link
 *   in the panel);
 * - Cmd+S / Ctrl+S saves the form instead of saving the web page.
 *
 * A form counts as changed once anything in it is typed or picked, until `saved` changes (pass
 * the action's result when it succeeds), or while `dirty` is true (for changes that aren't typed,
 * such as reordering with buttons).
 */
export function useEditorGuard<T extends HTMLFormElement = HTMLFormElement>({ saved, dirty }: { saved?: unknown; dirty?: boolean } = {}) {
  const formRef = useRef<T>(null);
  const [touched, setTouched] = useState(false);
  const [seenSaved, setSeenSaved] = useState(saved);
  if (saved !== seenSaved) {
    setSeenSaved(saved);
    setTouched(false);
  }
  const changed = touched || Boolean(dirty);

  // Anything typed or picked in the form marks it as changed.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const mark = () => setTouched(true);
    form.addEventListener("input", mark);
    form.addEventListener("change", mark);
    return () => {
      form.removeEventListener("input", mark);
      form.removeEventListener("change", mark);
    };
  }, []);

  // Leaving with unsaved changes.
  useEffect(() => {
    if (!changed) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    // Links inside the panel change the page without unloading it, so ask on the click. This runs
    // before the link's own handler (capture phase on the document).
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      if (!window.confirm(LEAVE_QUESTION)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [changed]);

  // Cmd+S / Ctrl+S saves the form being edited (or, with nothing focused, this one if it has changes).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "s" || !(event.metaKey || event.ctrlKey) || event.shiftKey || event.altKey) return;
      const form = formRef.current;
      if (!form) return;
      const active = document.activeElement;
      const focusedHere = active instanceof Node && form.contains(active);
      const nothingFocused = !active || active === document.body;
      if (!focusedHere && !(nothingFocused && changed)) return;
      event.preventDefault();
      form.requestSubmit();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [changed]);

  return { formRef, changed };
}

/** A small hint for the save bar. */
export const saveShortcutHint = "Tip: press ⌘S (Mac) or Ctrl+S (Windows) to save.";
