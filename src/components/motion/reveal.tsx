"use client";

import type { ReactNode } from "react";
import { useInView } from "@/components/motion/use-in-view";
import { cn } from "@/lib/cn";

/**
 * How a block enters (see `.reveal-block` in globals.css):
 * up: fades and rises (default) · fade: fades only · scale: grows from slightly smaller ·
 * left / right: slides in from that side · blur: comes into focus · pop: springs up from small ·
 * flip: tips forward from the top edge · clip: uncovers from the bottom.
 */
export type RevealVariant = "up" | "fade" | "scale" | "left" | "right" | "blur" | "pop" | "flip" | "clip";

/** A block that animates into view when it scrolls into the page. `delay` staggers siblings. */
export function Reveal({
  delay = 0,
  variant = "up",
  className,
  children,
}: {
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  children: ReactNode;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={cn("reveal-block", className)}
      data-variant={variant}
      data-revealed={inView ? "true" : undefined}
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </div>
  );
}
