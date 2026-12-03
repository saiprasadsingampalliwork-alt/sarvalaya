"use client";

import { useCallback, useRef, type ReactNode } from "react";
import { useScrollFrame } from "@/components/motion/use-in-view";
import { cn } from "@/lib/cn";

/**
 * A frame whose contents drift more slowly than the page as it scrolls past.
 * Put absolutely-filled images inside. The inner layer is taller than the frame, so the
 * edges never show. Off for visitors who prefer reduced motion.
 */
export function Parallax({ strength = 0.12, className, children }: { strength?: number; className?: string; children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);

  const update = useCallback(() => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;
    const rect = frame.getBoundingClientRect();
    const viewport = window.innerHeight;
    if (rect.bottom < 0 || rect.top > viewport) return;
    // -1 when the frame enters at the bottom, 1 when it leaves at the top.
    const progress = (viewport / 2 - (rect.top + rect.height / 2)) / (viewport / 2 + rect.height / 2);
    layer.style.transform = `translate3d(0, ${(progress * strength * rect.height).toFixed(1)}px, 0)`;
  }, [strength]);

  useScrollFrame(update);

  return (
    <div ref={frameRef} className={cn("relative overflow-hidden", className)}>
      <div ref={layerRef} className="absolute inset-x-0 -top-[14%] -bottom-[14%] will-change-transform">
        {children}
      </div>
    </div>
  );
}
