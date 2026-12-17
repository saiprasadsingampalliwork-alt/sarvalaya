import Image from "next/image";
import Link from "next/link";
import { FestivalEmblem } from "@/components/festival-emblem";
import { Reveal } from "@/components/motion/reveal";

export type FestivalCircle = { title: string; text: string; /** Empty until there is a photo: the gold festival emblem shows instead. */ image: string; alt: string; href: string; /** CSS object-position, e.g. "50% 30%". */ focus?: string };

/**
 * Shop by Festival: round photos with the name underneath. Rows wrap and centre, so any number of
 * festivals looks even: about six to a row on computers, four on tablets, three on phones.
 */
export function FestivalCircles({ festivals }: { festivals: readonly FestivalCircle[] }) {
  return (
    <ul className="mt-8 flex flex-wrap justify-center gap-x-3 gap-y-7 sm:gap-x-6 lg:gap-x-8 lg:gap-y-10">
      {festivals.map((festival, index) => (
        <li key={`${festival.href}-${index}`} className="w-[calc((100%-1.5rem)/3)] sm:w-[calc((100%-4.5rem)/4)] lg:w-[calc((100%-10rem)/6)]">
          <Reveal delay={(index % 6) * 70} variant="pop">
            <Link href={festival.href} className="group/circle flex flex-col items-center text-center">
              <span className="relative block aspect-square w-full max-w-44 overflow-hidden rounded-full border-2 border-gold/50 bg-ground/40 p-0 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.6)] transition-[border-color,box-shadow] duration-300 group-hover/circle:border-gold group-hover/circle:shadow-[0_0_0_4px_color-mix(in_oklab,var(--gold)_25%,transparent)] group-focus-visible/circle:border-gold">
                {festival.image ? (
                  <Image
                    src={festival.image}
                    alt={festival.alt}
                    fill
                    style={festival.focus ? { objectPosition: festival.focus } : undefined}
                    className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/circle:scale-110"
                    sizes="(max-width: 640px) 33vw, (max-width: 1024px) 25vw, 176px"
                  />
                ) : (
                  <FestivalEmblem iconClassName="motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/circle:scale-110" />
                )}
              </span>
              <span className="mt-3 font-serif text-base leading-tight font-bold text-cream transition-colors group-hover/circle:text-gold sm:text-lg">{festival.title}</span>
              {festival.text ? <span className="mt-0.5 text-[13px] leading-snug text-cream/70">{festival.text}</span> : null}
            </Link>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
