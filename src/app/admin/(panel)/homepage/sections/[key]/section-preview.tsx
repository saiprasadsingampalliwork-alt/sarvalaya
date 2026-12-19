"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "../../../icons";

const widths = { computer: 1280, phone: 390 } as const;

/** The shop's two looks: sandalwood (light, the default) and purple (dark). Visitors can switch between them. */
const themes = [
  { value: "sandalwood", label: "Light", hint: "Sandalwood" },
  { value: "purple", label: "Dark", hint: "Purple" },
] as const;
type Theme = (typeof themes)[number]["value"];
const noSubscribe = () => () => {};

/**
 * The section as the shop draws it, with the unsaved changes (see /admin/preview/section). Shown
 * at a computer's or a phone's width, scaled down to fit.
 */
export function SectionPreview({ sectionId, version, open, onClose }: { sectionId: string; version: number; open: boolean; onClose: () => void }) {
  const [device, setDevice] = useState<keyof typeof widths>("computer");
  // Until staff pick one, the preview shows the look this browser is using (the server can't know
  // it, so it is read once the page is running).
  const browserTheme = useSyncExternalStore(
    noSubscribe,
    (): Theme => (document.documentElement.getAttribute("data-theme") === "sandalwood" ? "sandalwood" : "purple"),
    (): Theme => "sandalwood",
  );
  const [picked, setTheme] = useState<Theme | null>(null);
  const theme = picked ?? browserTheme;
  const [boxWidth, setBoxWidth] = useState(0);
  const [height, setHeight] = useState(480);
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (event.data?.type === "section-preview-height" && typeof event.data.height === "number") setHeight(Math.min(4000, event.data.height));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Paints the preview in the chosen look. It changes only the preview, never this browser's own
  // choice of look (which lives in localStorage and is left alone).
  const applyTheme = useCallback(() => {
    const root = frameRef.current?.contentDocument?.documentElement;
    if (!root) return;
    if (theme === "sandalwood") root.setAttribute("data-theme", "sandalwood");
    else root.removeAttribute("data-theme");
  }, [theme]);
  useEffect(applyTheme, [applyTheme]);

  const width = widths[device];
  const scale = boxWidth ? Math.min(1, boxWidth / width) : 1;

  return (
    <section
      aria-label="Preview"
      className={cn(
        "flex-col gap-3 bg-ground",
        open ? "fixed inset-0 z-50 flex overflow-y-auto p-4" : "hidden",
        "xl:sticky xl:top-4 xl:z-auto xl:flex xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto xl:p-0",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">Preview</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[3px] border border-line p-0.5 text-sm" role="group" aria-label="Look">
            {themes.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={theme === option.value}
                title={`${option.hint} look`}
                onClick={() => setTheme(option.value)}
                className={cn("min-h-9 rounded-[2px] px-3", theme === option.value ? "bg-gold text-ground" : "text-cream/80 hover:text-gold")}
              >
                {option.label}
                <span className="sr-only"> ({option.hint})</span>
              </button>
            ))}
          </div>
          <div className="flex rounded-[3px] border border-line p-0.5 text-sm" role="group" aria-label="Screen size">
            {(["computer", "phone"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={device === option}
                onClick={() => setDevice(option)}
                className={cn("min-h-9 rounded-[2px] px-3 capitalize", device === option ? "bg-gold text-ground" : "text-cream/80 hover:text-gold")}
              >
                {option}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="flex size-9 items-center justify-center text-cream/80 hover:text-gold xl:hidden" aria-label="Close the preview">
            <Icon name="close" className="size-5" />
          </button>
        </div>
      </div>
      <p className="text-xs text-cream/65">Updates as you type, with the shop’s real products. Photos you’ve just chosen show after saving.</p>
      <div ref={boxRef} className="w-full">
        <div className="mx-auto overflow-hidden rounded-[4px] border border-line" style={{ width: width * scale, height: height * scale }}>
          <iframe
            ref={frameRef}
            key={sectionId}
            src={`/admin/preview/section?id=${encodeURIComponent(sectionId)}&v=${version}`}
            title="Preview of the section"
            onLoad={applyTheme}
            style={{ width, height, transform: `scale(${scale})`, transformOrigin: "top left" }}
            className="block border-0 bg-ground"
          />
        </div>
      </div>
    </section>
  );
}
