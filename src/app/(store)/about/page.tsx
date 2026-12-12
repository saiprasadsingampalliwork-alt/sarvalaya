import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LineIcon } from "@/components/line-icon";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { RevealWords } from "@/components/motion/reveal-words";
import { RollText } from "@/components/motion/roll-text";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/wordmark";
import { store } from "@/config/store";
import { addressLines, getSettings, telFromDisplay, whatsappNumber } from "@/lib/settings";
import {
  aboutGallery,
  aboutGuide,
  aboutHero,
  aboutPromises,
  aboutRange,
  aboutStats,
  aboutStory,
  aboutToday,
  aboutVisit,
  aboutVoices,
} from "@/content/about";
import { cn } from "@/lib/cn";
import { ArchWindow } from "./arch-window";
import { FlipSurface } from "./flip-surface";
import { Story } from "./story";
import { Voices as VoiceList } from "./voices";
import { PhotoTabs } from "./photo-tabs";
import { PromiseCards } from "./promise-cards";
import { RangeIndex } from "./range-index";

export const metadata: Metadata = {
  title: "About Us",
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
function Split({ label, light = false, sticky = true, children }: { label: string; light?: boolean; sticky?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      {/* Sticks to the top of the screen while a long section (like the timeline) scrolls past. */}
      <p className={cn("flex items-center gap-3 lg:col-span-3 lg:self-start lg:pt-3", sticky && "lg:sticky lg:top-8", light ? labelLight : labelDark)}>
        <span aria-hidden="true" className={cn("h-px w-8", light ? "bg-price" : "bg-gold")} />
        {label}
      </p>
      <div className="lg:col-span-9">{children}</div>
    </div>
  );
}

function Hero() {
  return (
    // Fills the first screen below the header (about 4.5rem tall), so the story only appears once you scroll.
    <section className="flex min-h-[calc(100lvh-4.5rem)] items-center overflow-hidden py-16" aria-labelledby="about-title">
      <Container className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <Reveal>
            {/* Larger than the other section labels, and with more room below, so it sits clearly above the title. */}
            <p className="flex items-center gap-4 text-sm font-semibold tracking-[0.3em] text-gold uppercase sm:text-lg">
              <span aria-hidden="true" className="h-px w-10 bg-gold sm:w-14" />
              {aboutHero.eyebrow}
            </p>
          </Reveal>
          {/* The name as the logo's wordmark; RevealWords (word by word) would not suit a single drawn mark. */}
          <Reveal variant="blur">
            <h1 id="about-title" className="mt-8 text-cream sm:mt-10">
              <Wordmark className="w-full max-w-[34rem]" />
            </h1>
          </Reveal>
          <Reveal delay={350} variant="blur">
            <p className="mt-6 max-w-xl font-serif text-2xl leading-snug text-gold sm:text-3xl">{aboutHero.tagline}</p>
          </Reveal>
        </div>
        <ArchWindow photos={aboutHero.photos} />
      </Container>
    </section>
  );
}

/**
 * The family story from 1977 to today, told as a long scroll in three chapters (see story.tsx).
 * Full width, so it sits outside the Container.
 */
function Timeline() {
  return (
    <section className="pb-24 sm:pb-32" aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="sr-only">
        Our story
      </h2>
      <Story story={aboutStory} />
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
    <section className="surface-light bg-paper py-24 text-ink sm:py-32" aria-labelledby="range-title">
      <Container>
        {/* Not sticky: the range photo lives in the label column and the label would slide over it. */}
        <Split label={aboutRange.label} light sticky={false}>
          <RevealWords as="h2" id="range-title" text={aboutRange.title} className="font-serif text-4xl leading-tight font-bold text-ink sm:text-5xl" />
          <RangeIndex items={aboutRange.items} closing={aboutRange.closing} />
        </Split>
      </Container>
    </section>
  );
}

function Voices() {
  return (
    <section className="surface-light bg-paper pb-24 text-ink sm:pb-32" aria-labelledby="voices-title">
      <Container>
        <Split label="In our words" light>
          <h2 id="voices-title" className="sr-only">
            In our words
          </h2>
          <VoiceList voices={aboutVoices} />
        </Split>
      </Container>
    </section>
  );
}

function Promises() {
  return (
    <section className="surface-light bg-paper pb-24 text-ink sm:pb-32" aria-labelledby="promises-title">
      {/* The cards run full width, and the heading travels with them inside their pinned screen. */}
      <PromiseCards
        items={aboutPromises.items}
        heading={
          <Container>
            <Split label={aboutPromises.label} light sticky={false}>
              <RevealWords as="h2" id="promises-title" text={aboutPromises.title} className="font-serif text-4xl leading-tight font-bold text-ink sm:text-6xl" />
            </Split>
          </Container>
        }
      />
    </section>
  );
}

async function Visit() {
  const { store: details_ } = await getSettings();
  const details = [
    { icon: "location", label: "Address", lines: addressLines(details_) },
    details_.hours ? { icon: "clock", label: "Hours", lines: [details_.hours] } : null,
    details_.phone ? { icon: "phone", label: "Phone", lines: [details_.phone], href: `tel:${telFromDisplay(details_.phone)}` } : null,
    details_.whatsapp ? { icon: "whatsapp", label: "WhatsApp", lines: [details_.whatsapp], href: `https://wa.me/${whatsappNumber(details_.whatsapp)}` } : null,
    details_.email ? { icon: "mail", label: "Email", lines: [details_.email], href: `mailto:${details_.email}` } : null,
  ].filter((detail) => detail !== null);

  return (
    <section className="surface-light bg-paper pb-24 text-ink sm:pb-32" aria-labelledby="visit-title">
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
              className="group inline-flex min-h-12 items-center rounded-[2px] bg-ink px-7 text-base font-semibold tracking-[0.05em] text-paper"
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
