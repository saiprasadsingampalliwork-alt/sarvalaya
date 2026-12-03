"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";

type Material = { title: string; text: string; href: string; focus: { x: number; y: number } | null };

/**
 * Crafted in Sacred Materials: a large photo beside the list of materials. Hovering or
 * focusing a material zooms the photo onto that material; clicking opens it in the shop.
 */
// How far the photo zooms in on a material, and so how much of the photo stays in view.
const ZOOM = 2.6;
const HALF_WINDOW = 50 / ZOOM;

/** Centre the zoomed view on the focus point, but never past the photo's edges. */
function zoomTransform(focus: { x: number; y: number } | null) {
  if (!focus) return "scale(1)";
  const clamp = (value: number) => Math.min(100 - HALF_WINDOW, Math.max(HALF_WINDOW, value));
  return `scale(${ZOOM}) translate(${(50 - clamp(focus.x)).toFixed(1)}%, ${(50 - clamp(focus.y)).toFixed(1)}%)`;
}

export function MaterialSwitcher({ materials, image }: { materials: readonly Material[]; image: { url: string; alt: string } }) {
  const [active, setActive] = useState(0);
  const focus = materials[active]?.focus ?? null;

  return (
    <div className="mt-12 grid items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] xl:gap-14">
      <Reveal variant="scale">
        {/* Same shape as the photo (16:9), so focus points in content/home.ts match the picture. */}
        <div className="relative aspect-video overflow-hidden rounded-[4px] border border-line">
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover transition-transform duration-700 ease-out"
            style={{ transform: zoomTransform(focus) }}
          />
        </div>
      </Reveal>
      <ul className="divide-y divide-ink/15 border-y border-ink/15">
        {materials.map((material, index) => {
          const selected = index === active;
          return (
            <li key={material.title}>
              <Reveal delay={index * 90} variant="blur">
                <Link
                  href={material.href}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  className="group/material flex min-h-11 items-center gap-5 py-4"
                >
                  <span
                    aria-hidden="true"
                    className={cn("h-px shrink-0 bg-price transition-all duration-300", selected ? "w-10" : "w-4 group-hover/material:w-10")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className={cn("block font-serif text-2xl font-bold transition-colors duration-200 sm:text-3xl", selected ? "text-price" : "text-ink")}>
                      {material.title}
                    </span>
                    <span className="mt-1 block text-base leading-relaxed text-ink/80">{material.text}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn("text-xl text-price transition-all duration-300", selected ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0")}
                  >
                    →
                  </span>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
