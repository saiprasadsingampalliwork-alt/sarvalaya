import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LineIcon } from "@/components/line-icon";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { RevealWords } from "@/components/motion/reveal-words";
import { RollText } from "@/components/motion/roll-text";
import { Container } from "@/components/ui/container";
import { store, storeAddressLines } from "@/config/store";
import {
  aboutGallery,
  aboutGuide,
  aboutHero,
  aboutPromises,
  aboutRange,
  aboutStats,
  aboutTimeline,
  aboutToday,
  aboutVisit,
  aboutVoices,
} from "@/content/about";
import { cn } from "@/lib/cn";
import { FlipSurface } from "./flip-surface";
import { PhotoTabs } from "./photo-tabs";
import { ScrollMark } from "./scroll-mark";

export const metadata: Metadata = {
  title: "About",
  description: `${store.name}: ${aboutHero.tagline} A Rathod family business in Visakhapatnam since 1977.`,
};

// Dark sections use gold labels and cream text; light (cream) sections use the price colour and ink.
const labelDark = "text-xs font-semibold tracking-[0.2em] text-gold uppercase";
const labelLight = "text-xs font-semibold tracking-[0.2em] text-price uppercase";

export default function AboutPage() {
  return (
    <FlipSurface>
      <Hero />
      <Timeline />
      <Stats />
      <Today />
      <Guide />
      {/* From here the page background changes to cream. */}
      <section data-flip-start className="pt-4" aria-label="Glimpses of the collection">
        <Container>
          <PhotoTabs sets={aboutGallery} />
        </Container>
      </section>
      <Range />
      <Voices />
      <Promises />
      <Visit />
    </FlipSurface>
  );
}

/** A label on the left and content on the right, the layout used by most sections. */
function Split({ label, light = false, children }: { label: string; light?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      {/* Sticks to the top of the screen while a long section (like the timeline) scrolls past. */}
      <p className={cn("flex items-center gap-3 lg:sticky lg:top-8 lg:col-span-3 lg:self-start lg:pt-3", light ? labelLight : labelDark)}>
        <span aria-hidden="true" className={cn("h-px w-8", light ? "bg-price" : "bg-gold")} />
        {label}
      </p>
      <div className="lg:col-span-9">{children}</div>
    </div>
  );
}

function Hero() {
  return (
    <section className="overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28" aria-labelledby="about-title">
      <Container className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Reveal>
            <p className={labelDark}>{aboutHero.eyebrow}</p>
          </Reveal>
          <RevealWords
            as="h1"
            text={aboutHero.title}
            className="mt-5 font-serif text-7xl leading-none font-bold text-cream sm:text-9xl xl:text-[10rem]"
          />
          <Reveal delay={350} variant="blur">
            <p className="mt-6 max-w-xl font-serif text-2xl leading-snug text-gold sm:text-3xl">{aboutHero.tagline}</p>
          </Reveal>
        </div>
        <FloatingMarks />
      </Container>
    </section>
  );
}

/**
 * Three copies of the logo drifting in the space beside the title: one large and two small,
 * each bobbing on its own rhythm with its ring turning as the page scrolls.
 */
function FloatingMarks() {
  const marks = [
    { className: "top-1/2 left-1/2 size-44 -translate-x-1/2 -translate-y-1/2 sm:size-60", speed: 0.12, duration: "9s", delay: "0s", glow: true },
    { className: "top-2 right-[6%] size-20 opacity-60 sm:size-24", speed: -0.2, duration: "7s", delay: "-2s", glow: false },
    { className: "bottom-4 left-[8%] size-14 opacity-40 sm:size-16", speed: 0.28, duration: "11s", delay: "-5s", glow: false },
  ];

  return (
    <Reveal delay={300}>
      <div className="relative h-72 sm:h-96" aria-hidden="true">
        {marks.map((mark) => (
          <span key={mark.className} className={cn("absolute", mark.className)}>
            {/* The float animation sits on an inner wrapper so it does not fight the centring transform. */}
            <span
              className={cn(
                "block size-full rounded-full motion-safe:animate-[float_var(--float-duration)_ease-in-out_infinite]",
                mark.glow && "shadow-[0_0_90px_color-mix(in_srgb,var(--gold)_28%,transparent)]",
              )}
              style={{ "--float-duration": mark.duration, animationDelay: mark.delay } as React.CSSProperties}
            >
              <ScrollMark className="size-full" speed={mark.speed} />
            </span>
          </span>
        ))}
      </div>
    </Reveal>
  );
}


/** The family story from 1977 to today, as a timeline that reveals entry by entry. */
function Timeline() {
  return (
    <section className="pb-24 sm:pb-32" aria-labelledby="timeline-title">
      <Container>
        <Split label="Our story">
          <RevealWords as="h2" id="timeline-title" text="A family story, nearly five decades long" className="font-serif text-4xl leading-tight font-bold text-cream sm:text-6xl" />
          <ol className="relative mt-14 border-l border-gold/40 pl-8 sm:pl-12">
            {aboutTimeline.map((entry, index) => (
              <li key={entry.title} className={cn("relative", index > 0 && "mt-14")}>
                {/* The dot on the timeline line. */}
                <span aria-hidden="true" className="absolute top-3 -left-[calc(2rem+5px)] size-2.5 rounded-full bg-gold ring-4 ring-ground sm:-left-[calc(3rem+5px)]" />
                <Reveal variant="left">
                  <p className="font-serif text-5xl leading-none font-bold text-gold sm:text-6xl">{entry.mark}</p>
                  <h3 className="mt-3 font-serif text-2xl font-bold text-cream sm:text-3xl">{entry.title}</h3>
                </Reveal>
                <Reveal delay={150} variant="up">
                  <p className="mt-3 max-w-3xl text-lg leading-relaxed text-cream/90">{entry.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Split>
      </Container>
    </section>
  );
}

function Stats() {
  return (
    <section className="pb-24 sm:pb-32" aria-label="At a glance">
      <Container>
        {/* The 1px gap over the line colour draws the dividers between cells. */}
        <dl className="grid gap-px border border-line bg-line sm:grid-cols-3">
          {aboutStats.map((stat, index) => (
            // The Reveal div is the dl's row wrapper, so dt/dd stay valid direct children of it.
            <Reveal
              key={stat.label}
              delay={index * 120}
              variant="pop"
              className="flex flex-col-reverse items-center gap-2 bg-ground px-4 py-10 text-center"
            >
              <dt className={labelDark}>{stat.label}</dt>
              <dd className="font-serif text-5xl font-bold text-gold sm:text-6xl">{stat.value}</dd>
            </Reveal>
          ))}
        </dl>
      </Container>
    </section>
  );
}

function Today() {
  return (
    <section className="pb-24 sm:pb-32" aria-label={aboutToday.label}>
      <Container>
        <Split label={aboutToday.label}>
          <RevealWords text={aboutToday.text} className="font-serif text-3xl leading-snug text-cream sm:text-[2.6rem]" />
        </Split>
      </Container>
    </section>
  );
}

function Guide() {
  return (
    <section className="pb-24 sm:pb-32" aria-labelledby="guide-title">
      <Container>
        <Split label={aboutGuide.label}>
          <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] xl:gap-14">
            <Parallax className="aspect-[4/5] rounded-[2px] border border-line">
              <Image src={aboutGuide.image.url} alt={aboutGuide.image.alt} fill className="object-cover" sizes="(max-width: 1280px) 100vw, 40vw" />
            </Parallax>
            <div className="xl:pt-10">
              <RevealWords as="h2" id="guide-title" text={aboutGuide.title} className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl" />
              {aboutGuide.paragraphs.map((paragraph, index) => (
                <Reveal key={paragraph} delay={index * 120}>
                  <p className="mt-6 text-lg leading-relaxed text-cream">{paragraph}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </Split>
      </Container>
    </section>
  );
}

function Range() {
  return (
    // surface-light: cream on its own, but see-through when the page background change is running
    // (see globals.css), so the change from dark to cream is visible.
    <section className="surface-light bg-cream py-24 text-ink sm:py-32" aria-labelledby="range-title">
      <Container>
        <Split label={aboutRange.label} light>
          <RevealWords as="h2" id="range-title" text={aboutRange.title} className="font-serif text-4xl leading-tight font-bold text-ink sm:text-5xl" />
          <ul className="mt-12 grid border-t border-ink/15 sm:grid-cols-2 sm:gap-x-10">
            {aboutRange.items.map((item, index) => (
              <li key={item} className="border-b border-ink/15">
                <Reveal delay={(index % 2) * 100} variant="fade" className="flex gap-5 py-5">
                  <span className="font-serif text-2xl leading-none font-bold text-price/50">{String(index + 1).padStart(2, "0")}</span>
                  <span className="text-lg leading-snug text-ink">{item}</span>
                </Reveal>
              </li>
            ))}
          </ul>
        </Split>
      </Container>
    </section>
  );
}

function Voices() {
  return (
    <section className="surface-light bg-cream pb-24 text-ink sm:pb-32" aria-labelledby="voices-title">
      <Container>
        <Split label="In our words" light>
          <h2 id="voices-title" className="sr-only">
            In our words
          </h2>
          <ul className="grid gap-12 lg:grid-cols-3 lg:gap-10">
            {aboutVoices.map((voice, index) => (
              <li key={voice.name}>
                <Reveal delay={index * 140} variant="up">
                  <figure className="flex h-full flex-col border-t-2 border-price pt-6">
                    <span aria-hidden="true" className="font-serif text-6xl leading-none text-price">
                      “
                    </span>
                    <blockquote className="mt-1 font-serif text-2xl leading-snug text-ink">{voice.quote}</blockquote>
                    <figcaption className="mt-6">
                      <span className="block font-semibold text-ink">{voice.name}</span>
                      <span className="block text-sm text-price">{voice.role}</span>
                    </figcaption>
                  </figure>
                </Reveal>
              </li>
            ))}
          </ul>
        </Split>
      </Container>
    </section>
  );
}

function Promises() {
  return (
    <section className="surface-light bg-cream pb-24 text-ink sm:pb-32" aria-labelledby="promises-title">
      <Container>
        <Split label={aboutPromises.label} light>
          <RevealWords as="h2" id="promises-title" text={aboutPromises.title} className="font-serif text-4xl leading-tight font-bold text-ink sm:text-6xl" />
          <ol className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
            {aboutPromises.items.map((item, index) => (
              <li key={item.title}>
                <Reveal delay={(index % 3) * 140} className="border-t border-ink/20 pt-6">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex size-12 items-center justify-center rounded-full border border-price/60 text-price">
                      <LineIcon slug={item.icon} className="size-6" />
                    </span>
                    <span className="font-serif text-4xl font-bold text-ink/20">{String(index + 1).padStart(2, "0")}</span>
                  </span>
                  <h3 className="mt-5 font-serif text-2xl font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-ink/80">{item.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </Split>
      </Container>
    </section>
  );
}

function Visit() {
  const details = [
    { icon: "location", label: "Address", lines: storeAddressLines() },
    store.hours ? { icon: "clock", label: "Hours", lines: [store.hours] } : null,
    { icon: "phone", label: "Phone", lines: [store.phone.display], href: `tel:${store.phone.tel}` },
    store.whatsapp
      ? { icon: "whatsapp", label: "WhatsApp", lines: [store.whatsapp.display], href: `https://wa.me/${store.whatsapp.number}` }
      : null,
    { icon: "mail", label: "Email", lines: [store.email], href: `mailto:${store.email}` },
  ].filter((detail) => detail !== null);

  return (
    <section className="surface-light bg-cream pb-24 text-ink sm:pb-32" aria-labelledby="visit-title">
      <Container className="grid gap-12 lg:grid-cols-2 lg:items-center xl:gap-20">
        <div>
          <p className={cn("flex items-center gap-3", labelLight)}>
            <span aria-hidden="true" className="h-px w-8 bg-price" />
            {aboutVisit.label}
          </p>
          <RevealWords as="h2" id="visit-title" text={aboutVisit.title} className="mt-5 font-serif text-4xl leading-tight font-bold text-ink sm:text-6xl" />
          <Reveal delay={200}>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/85">{aboutVisit.text}</p>
          </Reveal>
          <ul className="mt-10 grid gap-7 sm:grid-cols-2">
            {details.map((detail, index) => (
              <li key={detail.label}>
                <Reveal delay={index * 100} className="flex gap-3">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-price/60 text-price">
                    <LineIcon slug={detail.icon} className="size-5" />
                  </span>
                  <span>
                    <span className={labelLight}>{detail.label}</span>
                    {detail.lines.map((line) =>
                      "href" in detail && detail.href ? (
                        <a key={line} href={detail.href} className="mt-1 block text-base text-ink underline-offset-4 hover:underline">
                          {line}
                        </a>
                      ) : (
                        <span key={line} className="mt-1 block text-base leading-relaxed text-ink">
                          {line}
                        </span>
                      ),
                    )}
                  </span>
                </Reveal>
              </li>
            ))}
          </ul>
          <Reveal delay={400} className="mt-12 flex flex-wrap gap-3.5">
            <Link
              href="/shop"
              className="group inline-flex min-h-12 items-center rounded-[2px] bg-ink px-7 text-base font-semibold tracking-[0.05em] text-cream"
            >
              <RollText text="Shop the collection" />
            </Link>
            <Link
              href="/contact"
              className="group inline-flex min-h-12 items-center rounded-[2px] border border-ink px-7 text-base tracking-[0.05em] text-ink"
            >
              <RollText text="Contact us" />
            </Link>
          </Reveal>
          <Reveal delay={500}>
            <p className="mt-10 font-serif text-xl text-price italic">{store.family}</p>
          </Reveal>
        </div>
        <Parallax className="aspect-[4/5] rounded-[2px]">
          <Image src={aboutVisit.image.url} alt={aboutVisit.image.alt} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
        </Parallax>
      </Container>
    </section>
  );
}
