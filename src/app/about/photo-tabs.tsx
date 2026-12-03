"use client";

import Image from "next/image";
import { useState } from "react";
import { Parallax } from "@/components/motion/parallax";
import { cn } from "@/lib/cn";

type Photo = { url: string; alt: string };
type PhotoSet = { label: string; photos: Photo[] };

// Each tile drifts at its own speed, which gives the row a little depth while scrolling.
const tileStrength = [0.08, 0.16, 0.11];

/**
 * A row of up to three square photos, with labels that switch between photo sets.
 * Square tiles keep the square source photos sharp instead of stretching one across the page.
 */
export function PhotoTabs({ sets }: { sets: PhotoSet[] }) {
  const [active, setActive] = useState(0);
  const current = sets[active] ?? sets[0];
  if (!current) return null;

  return (
    <div className="relative">
      {/* The key restarts the fade each time the set changes. */}
      <ul key={current.label} className="grid grid-cols-2 gap-3 motion-safe:animate-[fade-in_700ms_ease-out] sm:grid-cols-3 sm:gap-5">
        {current.photos.slice(0, 3).map((photo, index) => (
          <li key={photo.url} className={cn(index === 0 && "col-span-2 sm:col-span-1")}>
            <Parallax strength={tileStrength[index] ?? 0.1} className={cn("rounded-[2px]", index === 0 ? "aspect-[4/3] sm:aspect-square" : "aspect-square")}>
              <Image src={photo.url} alt={photo.alt} fill className="object-cover" sizes="(max-width: 640px) 100vw, 33vw" />
            </Parallax>
          </li>
        ))}
      </ul>
      {sets.length > 1 ? (
        // Below the photos on phones (they would cover the small tiles), over them on larger screens.
        <div
          role="group"
          aria-label="Choose photos"
          className="mt-4 flex flex-wrap gap-2 sm:absolute sm:right-5 sm:bottom-5 sm:mt-0 sm:justify-end"
        >
          {sets.map((set, index) => (
            <button
              key={set.label}
              type="button"
              aria-pressed={index === active}
              onClick={() => setActive(index)}
              className={cn(
                "min-h-11 rounded-full border px-4 text-sm font-semibold backdrop-blur-md transition-colors duration-200",
                index === active
                  ? "border-gold bg-gold text-ground"
                  : // On cream below the photos (phones) the label is ink; over the photos it is a dark glass pill.
                    "border-ink/30 text-ink hover:border-price sm:border-cream/60 sm:bg-ground/55 sm:text-cream sm:hover:border-gold sm:hover:text-gold",
              )}
            >
              {set.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
