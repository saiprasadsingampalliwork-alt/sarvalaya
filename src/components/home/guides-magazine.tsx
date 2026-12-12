import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";

type Guide = { title: string; text: string };

/** Pooja Guides as a magazine spread: the first guide large with a photo, the rest as a numbered list. */
export function GuidesMagazine({ guides, image }: { guides: readonly Guide[]; image: { url: string; alt: string; focus?: string } }) {
  const [lead, ...rest] = guides;
  if (!lead) return null;

  return (
    <div className="mt-11 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:gap-12">
      <Reveal variant="flip">
        <article className="group/lead h-full overflow-hidden rounded-[4px] border border-line bg-card text-ink">
          <div className="relative aspect-[16/9] overflow-hidden">
            <Image
              src={image.url}
              alt={image.alt}
              fill
              style={image.focus ? { objectPosition: image.focus } : undefined}
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/lead:scale-105"
            />
          </div>
          <div className="p-6 sm:p-8">
            <Badge>FEATURED GUIDE</Badge>
            <h3 className="mt-3 font-serif text-3xl leading-tight font-bold sm:text-4xl">{lead.title}</h3>
            <p className="mt-3 text-lg leading-relaxed text-ink/85">{lead.text}</p>
            <p className="mt-4 font-semibold text-price">Read guide →</p>
          </div>
        </article>
      </Reveal>
      <ol className="flex flex-col divide-y divide-line border-y border-line">
        {rest.map((guide, index) => (
          <li key={guide.title}>
            <Reveal delay={index * 110} variant="left">
              <article className="group/guide flex gap-5 py-6">
                <span className="font-serif text-4xl leading-none font-bold text-gold/50 transition-colors duration-200 group-hover/guide:text-gold">
                  {String(index + 2).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-serif text-2xl leading-tight font-bold text-cream transition-colors duration-200 group-hover/guide:text-gold">
                    {guide.title}
                  </h3>
                  <p className="mt-2 text-base leading-relaxed text-cream/80">{guide.text}</p>
                </div>
              </article>
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}
