import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";

type Occasion = { title: string; text: string; image: string; alt: string; href: string; /** CSS object-position, e.g. "50% 30%". */ focus?: string };

/**
 * Not on the home page at the moment: Shop by Festival (festival-circles.tsx) took its place.
 *
 * Shop by Occasion as mixed-size tiles: the first two wide on top, the rest smaller below.
 * On phones the first tile is full width and the rest sit two to a row.
 */
export function OccasionTiles({ occasions }: { occasions: readonly Occasion[] }) {
  return (
    <ul className="mt-11 grid grid-cols-2 gap-4 lg:grid-cols-6 xl:gap-5">
      {occasions.map((occasion, index) => {
        const wide = index < 2;
        return (
          <li key={occasion.title} className={cn(index === 0 && "col-span-2", wide ? "lg:col-span-3" : "lg:col-span-2")}>
            <Reveal delay={index * 90} variant="clip" className="h-full">
              <Link
                href={occasion.href}
                className={cn(
                  "group/tile relative flex h-full flex-col justify-end overflow-hidden rounded-[4px] border border-gold pb-6",
                  wide ? "min-h-72 lg:min-h-96" : "min-h-64 lg:min-h-80",
                )}
              >
                <span className="absolute inset-0">
                  <Image
                    src={occasion.image}
                    alt={occasion.alt}
                    fill
                    style={occasion.focus ? { objectPosition: occasion.focus } : undefined}
                    className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/tile:scale-105"
                    sizes={wide ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 1024px) 50vw, 33vw"}
                  />
                </span>
                <span className="absolute inset-0 bg-gradient-to-b from-ground/0 from-35% to-ground/85" aria-hidden="true" />
                {/* Large titles only where the tile is wide: the first tile always, the second from desktop up. */}
                <span
                  className={cn(
                    "relative px-4 font-serif font-bold text-cream sm:px-6",
                    index === 0 ? "text-3xl lg:text-4xl" : wide ? "text-2xl lg:text-4xl" : "text-2xl",
                  )}
                >
                  {occasion.title}
                </span>
                <span className="relative mt-2 px-4 text-[15px] leading-snug text-cream sm:px-6">{occasion.text}</span>
                <span className="relative mt-3 px-4 text-sm font-semibold text-gold sm:px-6">
                  Shop now{" "}
                  <span aria-hidden="true" className="inline-block transition-transform duration-200 motion-safe:group-hover/tile:translate-x-1.5">
                    →
                  </span>
                </span>
              </Link>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}
