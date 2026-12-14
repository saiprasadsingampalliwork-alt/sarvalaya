import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";

export type CategoryCard = { name: string; line: string; image: string; alt: string; href: string; /** CSS object-position, e.g. "50% 30%". */ focus?: string };

/**
 * Shop by Category as a grid of upright cards: the photo on top, then the name, an optional short
 * line and "Shop Now". Six to a row on computers, three on tablets, two on phones.
 */
export function CategoryCards({ cards }: { cards: readonly CategoryCard[] }) {
  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6 lg:gap-5">
      {cards.map((card, index) => (
        <li key={`${card.href}-${index}`}>
          <Reveal delay={(index % 6) * 70} className="h-full">
            <Link
              href={card.href}
              className="group/card flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-band transition-[border-color,box-shadow] duration-300 hover:border-gold hover:shadow-[0_10px_28px_-14px_rgb(0_0_0/0.6)] focus-visible:border-gold"
            >
              <span className="relative block aspect-[4/5] overflow-hidden bg-ground/40">
                <Image
                  src={card.image}
                  alt={card.alt}
                  fill
                  style={card.focus ? { objectPosition: card.focus } : undefined}
                  className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/card:scale-105"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                />
              </span>
              <span className="flex flex-1 flex-col items-center justify-center px-2 py-3 text-center sm:py-4">
                <span className="font-serif text-lg leading-tight font-bold text-cream sm:text-xl">{card.name}</span>
                {card.line ? <span className="mt-1 text-[13px] leading-snug text-cream/75">{card.line}</span> : null}
                <span className="mt-2 text-[13px] font-semibold tracking-[0.06em] text-gold">
                  Shop Now{" "}
                  <span aria-hidden="true" className="inline-block transition-transform duration-200 motion-safe:group-hover/card:translate-x-1">
                    →
                  </span>
                </span>
              </span>
            </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
