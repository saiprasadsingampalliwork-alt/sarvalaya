"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * The shop and the staff panel each keep their own look in the browser, so a staff member can
 * work in one look without changing how the shop appears to them. The names must match the
 * start-up script in app/layout.tsx.
 */
export type ThemeArea = "shop" | "staff";
const STORAGE_KEYS: Record<ThemeArea, string> = { shop: "sarvalaya-theme", staff: "sarvalaya-staff-theme" };
const THEME_EVENT = "sarvalaya-theme-change";

// The second theme is sandalwood & gold. Gold & purple is switched off for now: to bring it
// back, swap the commented lines below (and in app/layout.tsx and app/globals.css).
// type Palette = "burgundy" | "purple";
type Palette = "burgundy" | "sandalwood";
const ALTERNATE = "sandalwood" as const;
// const ALTERNATE = "purple" as const;

/** Browser bar colour for each theme (matches --ground). */
const barColour: Record<Palette, string> = {
  burgundy: "#2B0A0F",
  sandalwood: "#ecd3a6",
  // purple: "#1f0b30",
};

function readTheme(): Palette {
  return document.documentElement.dataset.theme === ALTERNATE ? ALTERNATE : "burgundy";
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(THEME_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

/** While set on <html>, the switch's sun and moon play their change-over (see globals.css). */
const SWITCHING_CLASS = "theme-switching";
let switchingTimer: number | undefined;

/** Puts a look on the page, with no animation and without saving it. */
function showTheme(theme: Palette) {
  if (theme === ALTERNATE) document.documentElement.dataset.theme = ALTERNATE;
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", barColour[theme]);
  window.dispatchEvent(new Event(THEME_EVENT));
}

function savedTheme(area: ThemeArea): Palette {
  try {
    return localStorage.getItem(STORAGE_KEYS[area]) === ALTERNATE ? ALTERNATE : "burgundy";
  } catch {
    return "burgundy";
  }
}

function applyTheme(theme: Palette, area: ThemeArea) {
  // Only a tap animates the icons, never a page load.
  const root = document.documentElement;
  root.classList.remove(SWITCHING_CLASS);
  void root.offsetWidth; // restarts the animation if tapped again mid-way
  root.classList.add(SWITCHING_CLASS);
  window.clearTimeout(switchingTimer);
  switchingTimer = window.setTimeout(() => root.classList.remove(SWITCHING_CLASS), 700);

  try {
    localStorage.setItem(STORAGE_KEYS[area], theme);
  } catch {
    // Private browsing can refuse storage; the look still changes for this visit.
  }
  showTheme(theme);
}

export function ThemeToggle({ area = "shop" }: { area?: ThemeArea }) {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "burgundy" as const);

  // Moving between the shop and the staff panel without a full page load keeps the other area's
  // look on <html>, so put this area's saved look back.
  useEffect(() => {
    const wanted = savedTheme(area);
    if (readTheme() !== wanted) showTheme(wanted);
  }, [area]);
  const alternate = theme === ALTERNATE;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={alternate}
      aria-label="Light theme"
      title={alternate ? "Light (sandalwood) look: switch to dark" : "Dark (maroon) look: switch to light"}
      // aria-label={alternate ? "Gold and purple theme" : "Gold and burgundy theme"}
      // title={alternate ? "Gold & purple" : "Gold & burgundy"}
      onClick={() => applyTheme(alternate ? "burgundy" : ALTERNATE, area)}
      className="group inline-flex h-11 shrink-0 items-center rounded-full"
    >
      {/* A day/night switch: the moon side is the dark maroon look, the sun side the light sandalwood one. */}
      <span className="relative flex h-8 w-[60px] items-center justify-between rounded-full bg-cream/10 px-[9px] ring-1 ring-gold/45 transition-[box-shadow,background-color] ring-inset group-hover:ring-gold group-focus-visible:ring-2 group-focus-visible:ring-gold">
        <MoonIcon className="theme-track-icon theme-track-moon size-3.5 text-cream" />
        <SunIcon className="theme-track-icon theme-track-sun size-3.5 text-cream" />
        {/* Which icon the knob shows, and where it sits, follow the page's theme in CSS, so it is right from the first paint. */}
        <span className="theme-switch-thumb absolute top-1 left-1 flex size-6 items-center justify-center rounded-full bg-gold text-ground shadow-[0_1px_3px_rgb(0_0_0/0.35)]">
          <MoonIcon className="theme-switch-moon size-3.5" />
          <SunIcon className="theme-switch-sun size-3.5" />
        </span>
      </span>
    </button>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.6 14.6A8.5 8.5 0 0 1 9.4 3.4a8.5 8.5 0 1 0 11.2 11.2Z" />
    </svg>
  );
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" fill="currentColor" stroke="none" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}
