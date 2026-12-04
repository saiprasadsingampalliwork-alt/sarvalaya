"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type Photo = { readonly url: string; readonly alt: string };

// How long each photo stays before the next one fades in.
const STEP_MS = 4500;

/**
 * A temple-doorway arch beside the About title. Its thin gold outline draws itself in when the
 * page opens (with a small finial at the top), and inside it brass photos cross-fade one after
 * another, each easing out of a slow zoom. With reduced motion the outline is simply there and
 * the first photo stays.
 */
export function ArchWindow({ photos }: { photos: readonly Photo[] }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (photos.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setCurrent((index) => (index + 1) % photos.length), STEP_MS);
    return () => window.clearInterval(timer);
  }, [photos.length]);

  return (
    <div className="relative mx-auto w-full max-w-[13.5rem] sm:max-w-[22rem] lg:max-w-[26rem]">
      {/* Room above for the finial. */}
      <div className="relative mt-8 aspect-[3/4]">
        {/* The photos, clipped to the arch: a semicircle on top of a rectangle. */}
        <div className="absolute inset-3 overflow-hidden rounded-t-full bg-band">
          {photos.map((photo, index) => (
            <Image
              key={photo.url}
              src={photo.url}
              // Only the photo on show is described; the others are hidden from screen readers.
              alt={index === current ? photo.alt : ""}
              aria-hidden={index === current ? undefined : true}
              fill
              priority={index === 0}
              sizes="(max-width: 640px) 14rem, 26rem"
              className={cn(
                "object-cover transition-[opacity,scale] ease-out",
                // Fade over 1.2s; the zoom eases out over the whole time the photo is on show.
                "[transition-duration:1200ms,6000ms]",
                index === current ? "scale-100 opacity-100" : "scale-110 opacity-0",
              )}
            />
          ))}
          {/* A soft darkening at the foot, so the arch sits into the dark page. */}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-ground/60 to-transparent" />
        </div>

        {/* The gold outline, drawn in on load: an outer and a fine inner line, plus the finial. */}
        <svg aria-hidden="true" viewBox="0 0 300 400" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible text-gold" fill="none">
          <path className="arch-line" d="M2 400 V150 A148 148 0 0 1 298 150 V400" stroke="currentColor" strokeWidth="1.5" pathLength="1" vectorEffect="non-scaling-stroke" />
          <path className="arch-line [animation-delay:250ms]" d="M8 400 V150 A142 142 0 0 1 292 150 V400" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" pathLength="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <span aria-hidden="true" className="arch-finial absolute -top-7 left-1/2 flex -translate-x-1/2 flex-col items-center text-gold">
          <span className="block size-2.5 rounded-full bg-current" />
          <span className="mt-1 block h-5 w-px bg-current" />
        </span>
      </div>

      {/* Which photo is showing, as small dots under the arch. */}
      <div aria-hidden="true" className="mt-5 flex justify-center gap-2">
        {photos.map((photo, index) => (
          <span key={photo.url} className={cn("h-1 rounded-full bg-gold transition-all duration-500", index === current ? "w-6 opacity-100" : "w-2 opacity-40")} />
        ))}
      </div>
    </div>
  );
}
