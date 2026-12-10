"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { useScrollFrame } from "@/components/motion/use-in-view";

/**
 * The About page background. It changes from the theme's page colour to the light paper colour once the
 * element marked `data-flip-start` reaches the top fifth of the screen (so the dark sections
 * above have mostly scrolled away), and back when scrolling up.
 * Sections after that marker are styled for the cream background.
 */
export function FlipSurface({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [light, setLight] = useState(false);

  const update = useCallback(() => {
    const marker = rootRef.current?.querySelector("[data-flip-start]");
    if (!marker) return;
    setLight(marker.getBoundingClientRect().top < window.innerHeight * 0.2);
  }, []);

  // With reduced motion the scroll hook does nothing; light sections then keep their own
  // cream background (see .surface-light in globals.css).
  useScrollFrame(update);

  return (
    <div ref={rootRef} data-surface={light ? "light" : "dark"} className="bg-ground transition-colors duration-700 ease-out data-[surface=light]:bg-paper">
      {children}
    </div>
  );
}
