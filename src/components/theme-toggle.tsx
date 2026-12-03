"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "sarvalaya-theme";
const THEME_EVENT = "sarvalaya-theme-change";

type Palette = "burgundy" | "purple";

function readTheme(): Palette {
  return document.documentElement.dataset.theme === "purple" ? "purple" : "burgundy";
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
  if (theme === "purple") document.documentElement.dataset.theme = "purple";
  else delete document.documentElement.dataset.theme;

  localStorage.setItem(STORAGE_KEY, theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "purple" ? "#1f0b30" : "#2B0A0F");
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "burgundy" as const);
  const purple = theme === "purple";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={purple}
      aria-label={purple ? "Gold and purple theme" : "Gold and burgundy theme"}
      title={purple ? "Gold & purple" : "Gold & burgundy"}
      onClick={() => applyTheme(purple ? "burgundy" : "purple")}
      className="inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full"
    >
      <span className="relative h-7 w-[52px] rounded-full bg-[linear-gradient(to_right,#2b0a0f_50%,#1f0b30_50%)] p-0.5 ring-1 ring-gold ring-inset">
        <span className="theme-switch-thumb block size-6 rounded-full bg-gold" />
      </span>
    </button>
  );
}
