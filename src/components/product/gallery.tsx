"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/cn";

type GalleryImage = { url: string; alt: string };

export function Gallery({ images, name }: { images: GalleryImage[]; name: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? images[0];

  if (!current) {
    return (
      <div className="flex aspect-square items-center justify-center bg-band px-6 text-center font-serif text-4xl text-gold">
        {name}
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-square">
        <Image
          src={current.url}
          alt={current.alt}
          fill
          priority
          className="object-cover"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
      </div>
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
                <Image src={image.url} alt="" width={64} height={64} className="size-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
