"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sarvalaya-theme";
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

function applyTheme(theme: Palette) {
  if (theme === ALTERNATE) document.documentElement.dataset.theme = ALTERNATE;
  else delete document.documentElement.dataset.theme;

  localStorage.setItem(STORAGE_KEY, theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", barColour[theme]);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "burgundy" as const);
  const alternate = theme === ALTERNATE;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={alternate}
      aria-label={alternate ? "Sandalwood and gold theme" : "Gold and burgundy theme"}
      title={alternate ? "Sandalwood & gold" : "Gold & burgundy"}
      // aria-label={alternate ? "Gold and purple theme" : "Gold and burgundy theme"}
      // title={alternate ? "Gold & purple" : "Gold & burgundy"}
      onClick={() => applyTheme(alternate ? "burgundy" : ALTERNATE)}
      className="inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full"
    >
      {/* The track shows both themes' colours: burgundy on the left, sandalwood on the right. */}
      <span className="relative h-7 w-[52px] rounded-full bg-[linear-gradient(to_right,#2b0a0f_50%,#ecd3a6_50%)] p-0.5 ring-1 ring-gold ring-inset">
        {/* Purple track: bg-[linear-gradient(to_right,#2b0a0f_50%,#1f0b30_50%)] */}
        <span className="theme-switch-thumb block size-6 rounded-full bg-gold" />
      </span>
    </button>
  );
}
