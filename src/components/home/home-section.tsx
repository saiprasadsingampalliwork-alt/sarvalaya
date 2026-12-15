// import Link from "next/link"; // used by the commented-out Festival banner
import { Suspense } from "react";
import { ArrivalsCarousel } from "@/components/home/arrivals-carousel";
import { CategoryCards } from "@/components/home/category-cards";
import { DeityStrip } from "@/components/home/deity-strip";
import { EssentialsShelf } from "@/components/home/essentials-shelf";
import { FaqList } from "@/components/home/faq-list";
import { FestivalCircles } from "@/components/home/festival-circles";
import { FeaturedGrid, FeaturedGridSkeleton } from "@/components/home/featured-grid";
import { GuidesMagazine } from "@/components/home/guides-magazine";
import { MaterialSwitcher } from "@/components/home/material-switcher";
import { NewsletterForm } from "@/components/home/newsletter-form";
import { OfferCards, OfferCardsSkeleton } from "@/components/home/offer-cards";
import { ShelfSkeleton } from "@/components/home/product-shelf";
// import { QuoteCarousel } from "@/components/home/quote-carousel"; // used by the commented-out Voices of Devotees
import { SetCards } from "@/components/home/set-cards";
import { Reveal } from "@/components/motion/reveal";
// import { RevealWords } from "@/components/motion/reveal-words"; // used by the commented-out Festival banner
import { Button } from "@/components/ui/button";
// import { Chip } from "@/components/ui/chip"; // used by the commented-out "Shop by Budget" chips
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
// import { budgets } from "@/content/home"; // used by the commented-out "Shop by Budget" chips
import { cn } from "@/lib/cn";
import type { SectionContent } from "@/lib/home-sections";
import type { HomeSection, HomeSectionKey } from "@/lib/settings";

/** A section's button, shown only when it has both a text and a link. */
function SectionButton({ fields }: { fields: Record<string, string> }) {
  if (!fields.buttonLabel || !fields.buttonHref) return null;
  return (
    <Reveal className="mt-11 text-center">
      <Button href={fields.buttonHref} variant="outline">
        {fields.buttonLabel}
      </Button>
    </Reveal>
  );
}

/** The centred heading in spaced capitals used by the "Shop by" grids, with an optional small line above. */
function ShopHeading({ id, eyebrow, title }: { id: string; eyebrow?: string; title: string }) {
  return (
    <Reveal className="text-center">
      {eyebrow ? <p className="text-[13px] tracking-[0.3em] text-gold">{eyebrow}</p> : null}
      <h2 id={id} className={cn("text-xl font-bold tracking-[0.18em] text-cream uppercase sm:text-2xl", eyebrow && "mt-2")}>
        {title}
      </h2>
    </Reveal>
  );
}

const zoomPoint = (x: string, y: string) => (x && y ? { x: Number(x), y: Number(y) } : null);
const optional = (value: string | undefined) => value || undefined;

// ---------------------------------------------------------------------------------------------
// Each kind's background and spacing

const frames: Record<HomeSectionKey, string> = {
  offers: "pt-10 pb-2 sm:pt-14",
  categories: "pt-14 pb-4 sm:pt-16",
  "featured-idols": "py-16 sm:py-20",
  arrivals: "pb-16 sm:pb-20",
  festivals: "border-y border-line bg-band py-14 sm:py-20",
  materials: "bg-paper text-ink py-20 sm:py-24",
  essentials: "py-16 sm:py-20",
  sets: "border-y border-line bg-band py-16 sm:py-[88px]",
  mantra: "bg-band px-6 py-8",
  deities: "border-y border-line bg-band py-14",
  guides: "border-y border-line bg-band py-16 sm:py-[88px]",
  // voices: "py-16 sm:py-24", // Voices of Devotees: switched off
  faq: "border-y border-line bg-band py-16 sm:py-[88px]",
  // festival: "festival-band px-6 py-20", // Festival banner: switched off
  newsletter: "py-16 sm:pt-[5.5rem] sm:pb-0",
};

/**
 * One home page section, drawn from its content and settings. Used by the home page and by the
 * staff panel's live preview.
 */
export function HomeSectionView({ section, content }: { section: HomeSection; content: SectionContent }) {
  const { fields, items, products } = content;
  // Copies get their own element ids, so two of a kind can sit on one page.
  const uid = (base: string) => (section.id === section.type ? base : `${base}-${section.id}`);
  const frame = frames[section.type];

  switch (section.type) {
    case "offers":
      return (
        <section className={frame} aria-labelledby={uid("offers-title")}>
          <Container>
            <Reveal variant="scale">
              <div className="festival-band relative overflow-hidden rounded-xl px-6 py-5 text-center shadow-[0_12px_30px_-18px_rgb(0_0_0/0.7)] sm:py-7">
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
                <h2 id={uid("offers-title")} className="relative font-serif text-xl font-bold tracking-[0.08em] text-balance uppercase min-[360px]:text-2xl min-[400px]:text-3xl sm:text-5xl sm:tracking-[0.12em]">
                  <span aria-hidden="true" className="mr-2 text-base sm:mr-3 sm:text-3xl">✦</span>
                  {fields.title}
                  <span aria-hidden="true" className="ml-2 text-base sm:ml-3 sm:text-3xl">✦</span>
                </h2>
              </div>
            </Reveal>
            <Suspense fallback={<OfferCardsSkeleton count={items.length} />}>
              <OfferCards
                cards={items.map((item) => ({ headline: item.headline, name: item.name, note: item.note, image: item.image, alt: item.alt, href: item.href, focus: item.imageFocus || undefined }))}
                code={fields.offerCode}
                text={fields.offerText}
              />
            </Suspense>
          </Container>
        </section>
      );
    case "categories":
      return (
        <section className={frame} aria-labelledby={uid("categories-title")}>
          <Container>
            <ShopHeading id={uid("categories-title")} title={fields.title} />
            <CategoryCards
              cards={items.map((item) => ({ name: item.name, line: item.line, image: item.image, alt: item.alt, href: item.href, focus: item.imageFocus || undefined }))}
            />
          </Container>
        </section>
      );
    case "featured-idols":
      return (
        <section id={uid("idols")} className={frame} aria-labelledby={uid("idols-title")}>
          <Container>
            <SectionHeading reveal id={uid("idols-title")} eyebrow={optional(fields.eyebrow)} title={fields.title} subtitle={optional(fields.subtitle)} />
            <Suspense fallback={<FeaturedGridSkeleton />}>
              <FeaturedGrid pick={products!} />
            </Suspense>
            <SectionButton fields={fields} />
          </Container>
        </section>
      );
    case "arrivals":
      return (
        <section className={frame} aria-labelledby={uid("arrivals-title")}>
          <Container>
            <SectionHeading reveal id={uid("arrivals-title")} eyebrow={optional(fields.eyebrow)} title={fields.title} />
            <Suspense fallback={<ShelfSkeleton />}>
              <ArrivalsCarousel count={products!.count} categories={products!.categories} newLabel={fields.newLabel} bestLabel={fields.bestLabel} />
            </Suspense>
          </Container>
        </section>
      );
    case "festivals":
      return (
        <section className={frame} aria-labelledby={uid("festivals-title")}>
          <Container>
            <ShopHeading id={uid("festivals-title")} eyebrow={optional(fields.eyebrow)} title={fields.title} />
            <FestivalCircles
              festivals={items.map((item) => ({ title: item.title, text: item.text, image: item.image, alt: item.alt, href: item.href, focus: item.imageFocus || undefined }))}
            />
            {/* "Shop by Budget" chips: switched off for now. To bring them back, uncomment this and the
                Chip and budgets imports at the top.
            <div className="mt-10 text-center">
              <p className="text-[13px] tracking-[0.3em] text-gold">SHOP BY BUDGET</p>
              <ul className="mt-4 flex flex-wrap justify-center gap-2">
                {budgets.map((budget) => (
                  <li key={budget.href}>
                    <Chip href={budget.href}>{budget.label}</Chip>
                  </li>
                ))}
              </ul>
            </div>
            */}
          </Container>
        </section>
      );
    case "materials":
      return (
        <section id={uid("materials")} className={frame} aria-labelledby={uid("materials-title")}>
          <Container>
            <SectionHeading reveal id={uid("materials-title")} tone="on-light" title={fields.title} subtitle={optional(fields.subtitle)} />
            <MaterialSwitcher
              materials={items.map((item) => ({ title: item.title, text: item.text, href: item.href, focus: zoomPoint(item.focusX, item.focusY) }))}
              image={{ url: fields.image, alt: fields.imageAlt }}
            />
          </Container>
        </section>
      );
    case "essentials":
      return (
        <section id={uid("essentials")} className={frame} aria-labelledby={uid("essentials-title")}>
          <Container>
            <SectionHeading reveal id={uid("essentials-title")} title={fields.title} subtitle={optional(fields.subtitle)} />
            <Suspense fallback={<ShelfSkeleton />}>
              <EssentialsShelf pick={products!} href={fields.buttonHref} label={fields.buttonLabel} />
            </Suspense>
          </Container>
        </section>
      );
    case "sets":
      return (
        <section className={frame} aria-labelledby={uid("sets-title")}>
          <Container>
            <SectionHeading reveal eyebrow={optional(fields.eyebrow)} title={fields.title} subtitle={optional(fields.subtitle)} id={uid("sets-title")} />
            <Suspense fallback={<ShelfSkeleton />}>
              <SetCards pick={products!} />
            </Suspense>
            <SectionButton fields={fields} />
          </Container>
        </section>
      );
    case "mantra":
      return (
        <section className={cn(frame, "text-center")} aria-label={fields.label || "Mantra"}>
          <Reveal variant="blur">
            {fields.label ? <p className="text-[13px] tracking-[0.3em] text-gold">{fields.label}</p> : null}
            <p className="mt-2 font-serif text-4xl font-bold text-cream">{fields.mantra}</p>
            {fields.meaning ? <p className="mt-1 text-base text-cream">{fields.meaning}</p> : null}
          </Reveal>
        </section>
      );
    case "deities":
      return (
        <section className={frame} aria-label="Shop by deity">
          <DeityStrip deities={items.map((item) => ({ mark: item.mark, name: item.name, href: item.href }))} />
        </section>
      );
    case "guides":
      return (
        <section className={frame} aria-labelledby={uid("guides-title")}>
          <Container>
            <SectionHeading reveal id={uid("guides-title")} eyebrow={optional(fields.eyebrow)} title={fields.title} />
            <GuidesMagazine guides={items.map((item) => ({ title: item.title, text: item.text }))} image={{ url: fields.image, alt: fields.imageAlt, focus: fields.imageFocus }} />
          </Container>
        </section>
      );
    /* Voices of Devotees: switched off (see homeSectionLabels in settings.ts).
    case "voices":
      return (
        <section className={frame} aria-labelledby={uid("reviews-title")}>
          <Container>
            <SectionHeading reveal id={uid("reviews-title")} title={fields.title} subtitle={optional(fields.subtitle)} />
            <QuoteCarousel quotes={items.map((item) => ({ quote: item.quote, name: item.name }))} />
          </Container>
        </section>
      );
    */
    case "faq":
      return (
        <section className={frame} aria-labelledby={uid("faq-title")}>
          <Container>
            <SectionHeading reveal id={uid("faq-title")} title={fields.title} />
            <FaqList faqs={items.map((item) => ({ question: item.question, answer: item.answer }))} />
          </Container>
        </section>
      );
    /* Festival banner: switched off (see homeSectionLabels in settings.ts).
    case "festival":
      return (
        <section id={uid("festival")} className={cn(frame, "text-center")} aria-labelledby={uid("festival-title")}>
          <div className="mx-auto flex max-w-[700px] flex-col items-center gap-4">
            {fields.eyebrow ? (
              <Reveal>
                <p className="text-[13px] tracking-[0.3em]">{fields.eyebrow}</p>
              </Reveal>
            ) : null}
            <RevealWords as="h2" id={uid("festival-title")} text={fields.title} className="font-serif text-4xl font-bold sm:text-5xl" />
            {fields.subtitle ? (
              <Reveal delay={250}>
                <p className="text-lg leading-relaxed">{fields.subtitle}</p>
              </Reveal>
            ) : null}
            {fields.buttonLabel && fields.buttonHref ? (
              <Reveal delay={400} variant="pop">
                <Link href={fields.buttonHref} className="inline-flex min-h-11 items-center justify-center bg-ground px-7 font-semibold tracking-[0.05em] text-gold">
                  {fields.buttonLabel}
                </Link>
              </Reveal>
            ) : null}
          </div>
        </section>
      );
    */
    case "newsletter":
      return (
        <section className={cn(frame, "text-center")} aria-labelledby={uid("newsletter-title")}>
          <Container>
            <div className="rounded-[4px] border border-gold bg-ground px-6 py-14">
              <SectionHeading reveal id={uid("newsletter-title")} title={fields.title} subtitle={optional(fields.subtitle)} />
              <Reveal delay={400} variant="scale">
                <NewsletterForm />
              </Reveal>
            </div>
          </Container>
        </section>
      );
  }
}
