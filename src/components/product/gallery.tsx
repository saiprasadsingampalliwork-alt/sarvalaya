"use client";

import Image from "next/image";
import { focusStyle } from "@/lib/photo-guides";
import { useRef, useState } from "react";
import { Lightbox } from "@/components/product/lightbox";
import { cn } from "@/lib/cn";

type GalleryImage = { url: string; alt: string; focus?: string | null };

export function Gallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const zoomRef = useRef<HTMLDivElement>(null);
  const current = images[index] ?? images[0];

  // With a mouse, hovering the photo magnifies it around the pointer.
  function magnify(event: React.PointerEvent<HTMLButtonElement>) {
    const layer = zoomRef.current;
    if (!layer || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    layer.style.transformOrigin = `${x}% ${y}%`;
    layer.style.transform = "scale(2)";
  }
  function unmagnify() {
    if (zoomRef.current) zoomRef.current.style.transform = "";
  }

  if (!current) {
    return (
      <div className="flex aspect-square items-center justify-center bg-band px-6 text-center font-serif text-4xl text-gold">
        {name}
      </div>
    );
  }

  return (
    <div>
      {/* The photo opens the full-screen viewer, where it can be zoomed (pinch, double tap, wheel). */}
      <button
        type="button"
        onClick={() => setViewerOpen(true)}
        onPointerMove={magnify}
        onPointerLeave={unmagnify}
        aria-label={`Open a larger, zoomable view of image ${index + 1} of ${name}`}
        className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden"
      >
        <div ref={zoomRef} className="absolute inset-0 transition-transform duration-200 ease-out motion-reduce:transition-none">
          <Image
            src={current.url}
            alt={current.alt}
            fill
            priority
            style={focusStyle(current.focus)}
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
        <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-line bg-ground/85 px-3 py-1.5 text-xs text-cream backdrop-blur-sm transition-opacity group-hover:opacity-0">
          <svg viewBox="0 0 24 24" className="size-4 text-gold" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="m20 20-4.2-4.2M8 11h6M11 8v6" />
          </svg>
          <span className="[@media(hover:hover)]:hidden">Tap to zoom</span>
          <span className="hidden [@media(hover:hover)]:inline">Click to zoom</span>
        </span>
      </button>
      <Lightbox
        images={images}
        name={name}
        index={index}
        open={viewerOpen}
        onIndexChange={setIndex}
        onClose={() => setViewerOpen(false)}
      />
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2">
          {images.map((image, imageIndex) => (
            <li key={`${image.url}-${imageIndex}`}>
              <button
                type="button"
                aria-pressed={imageIndex === index}
                aria-label={`Show image ${imageIndex + 1} of ${name}`}
                onClick={() => setIndex(imageIndex)}
                className={cn("size-16 overflow-hidden border", imageIndex === index ? "border-gold" : "border-line")}
              >
                <Image src={image.url} alt="" width={64} height={64} style={focusStyle(image.focus)} className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
