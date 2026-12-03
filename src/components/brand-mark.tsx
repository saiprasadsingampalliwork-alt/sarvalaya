import { cn } from "@/lib/cn";

/**
 * The Sarvalaya emblem, drawn as two stacked layers (mandala ring + bell) so the ring can
 * turn on its own in the loader. Both layers together match assets/logos/sarvalaya-logo.svg.
 */
export function BrandMark({ className, spinning = false }: { className?: string; spinning?: boolean }) {
  return (
    <span className={cn("relative block shrink-0", className)} aria-hidden="true">
      {/* Plain <img>: these SVGs are served as-is and must not go through the image optimiser. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/logos/sarvalaya-logo-ring.svg"
        alt=""
        className={cn("absolute inset-0 size-full", spinning && "motion-safe:animate-[spin_14s_linear_infinite]")}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/logos/sarvalaya-logo-center.svg"
        alt=""
        className={cn("absolute inset-0 size-full", spinning && "motion-safe:animate-[logo-breathe_2.4s_ease-in-out_infinite]")}
      />
    </span>
  );
}
