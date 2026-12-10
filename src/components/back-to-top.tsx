"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/** How far down (in pixels) the visitor scrolls before the button appears. */
const SHOW_AFTER = 400;

/**
 * Round "Back to top" button that floats in the bottom-right corner on every page once the visitor
 * has scrolled down a little, and hides again near the top. Tapping it scrolls smoothly to the top
 * (or jumps there when the visitor prefers reduced motion), then moves keyboard focus to the logo
 * link at the start of the header so the next Tab continues from the top of the page.
 * On phones it rises above the cart page's fixed total bar (see .back-to-top in globals.css).
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setVisible(window.scrollY > SHOW_AFTER));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  function goToTop() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    document.querySelector<HTMLElement>('header a[href="/"]')?.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={goToTop}
      aria-label="Back to top"
      title="Back to top"
      aria-hidden={visible ? undefined : true}
      tabIndex={visible ? undefined : -1}
      className={cn(
        "back-to-top group fixed right-4 bottom-5 z-40 inline-flex size-12 items-center justify-center rounded-full border border-gold bg-ground/90 text-gold shadow-[0_10px_24px_-12px_rgb(0_0_0/0.6)] backdrop-blur-sm transition-[opacity,translate,background-color,color,bottom] duration-300 hover:bg-gold hover:text-ground sm:right-8 sm:bottom-8",
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5 transition-transform duration-200 group-hover:-translate-y-0.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  );
}
