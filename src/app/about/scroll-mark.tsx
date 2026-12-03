"use client";

import { useCallback, useRef } from "react";
import { useScrollFrame } from "@/components/motion/use-in-view";

/**
 * The logo, with its mandala ring turning as the page scrolls.
 * `speed` sets degrees per pixel scrolled; a negative value turns the other way.
 */
export function ScrollMark({ className, speed = 0.12 }: { className?: string; speed?: number }) {
  const ringRef = useRef<HTMLImageElement>(null);

  const update = useCallback(() => {
    if (ringRef.current) ringRef.current.style.transform = `rotate(${(window.scrollY * speed).toFixed(1)}deg)`;
  }, [speed]);

  useScrollFrame(update);

  return (
    <span className={`relative block ${className ?? ""}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ringRef} src="/assets/logos/sarvalaya-logo-ring.svg" alt="" className="absolute inset-0 size-full will-change-transform" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/logos/sarvalaya-logo-center.svg" alt="" className="absolute inset-0 size-full" />
    </span>
  );
}
