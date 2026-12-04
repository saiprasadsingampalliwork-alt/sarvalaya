// import Image from "next/image"; // used by the commented-out Om mandala in the hero
import Link from "next/link";
import { Suspense } from "react";
import { ArrivalsCarousel } from "@/components/home/arrivals-carousel";
import { DeityStrip } from "@/components/home/deity-strip";
import { EssentialsShelf } from "@/components/home/essentials-shelf";
import { FaqList } from "@/components/home/faq-list";
import { FeaturedGrid, FeaturedGridSkeleton } from "@/components/home/featured-grid";
import { GuidesMagazine } from "@/components/home/guides-magazine";
import { MaterialSwitcher } from "@/components/home/material-switcher";
import { NewsletterForm } from "@/components/home/newsletter-form";
import { OccasionTiles } from "@/components/home/occasion-tiles";
import { QuoteCarousel } from "@/components/home/quote-carousel";
import { SetCards } from "@/components/home/set-cards";
import { ShelfSkeleton } from "@/components/home/product-shelf";
import { Reveal } from "@/components/motion/reveal";
import { RevealWords } from "@/components/motion/reveal-words";
import { Band } from "@/components/ui/band";
import { Button } from "@/components/ui/button";
// import { Chip } from "@/components/ui/chip"; // used by the commented-out "Shop by Budget" chips
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { /* budgets, */ deities, faqs, guides, materials, occasions, voices } from "@/content/home";
// Used by the commented-out "Shop by Category" section below.
// import { getCategoryTree } from "@/lib/catalog";
// import { categoryHref } from "@/lib/shop-params";

// Used by the commented-out "Shop by Category" tiles below; uncomment together with them.
// const shelfGrid = "grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[720px]:grid-cols-3 min-[1100px]:grid-cols-5";

/*
"Shop by Category" tiles: switched off because the header already lists the categories.
To bring them back, uncomment this, the two imports above and the section in HomePage.

async function CategoryTiles() {
  const categories = await getCategoryTree();

  return (
    <ul className={`${shelfGrid} mt-11`}>
      {categories.map((category) => (
        <li key={category.slug}>
          <Link
            href={categoryHref(category.slug)}
            className="relative flex min-h-64 flex-col justify-end overflow-hidden rounded-[4px] border border-gold pb-5 text-center"
          >
            {category.imageUrl ? (
              <span className="absolute inset-0">
                <Image src={category.imageUrl} alt="" fill className="object-cover" sizes="(max-width: 480px) 100vw, 220px" />
              </span>
            ) : null}
            <span className="absolute inset-0 bg-gradient-to-b from-ground/5 from-30% to-ground/85" aria-hidden="true" />
            <span className="relative px-4 font-serif text-2xl font-bold text-cream">{category.name}</span>
            <span className="relative mt-1 px-4 text-sm text-cream">
              {category.children.length} {category.children.length === 1 ? "collection" : "collections"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
*/

export default function HomePage() {
  return (
    <>
      {/* Fills the first screen below the header (about 4.5rem tall), so the next sections only appear once you scroll. */}
      <section className="home-hero flex min-h-[calc(100lvh-4.5rem)] items-center py-14 sm:py-20" aria-labelledby="hero-title">
        <Container className="flex flex-wrap items-center gap-10">
          <div className="flex min-w-0 flex-1 basis-[440px] flex-col gap-5">
            {/* The hero is in view on load, so these play in sequence as the page opens. */}
            <Reveal variant="left">
              <p className="text-sm tracking-[0.2em] text-gold sm:tracking-[0.3em]">॥ SHREE GANESHAYA NAMAH ॥</p>
            </Reveal>
            <Reveal delay={120} variant="left">
              <h1 id="hero-title" className="font-serif text-5xl leading-none font-bold text-cream sm:text-6xl lg:text-[4.25rem]">
                Bring the Divine <span className="theme-accent">Home</span>
              </h1>
            </Reveal>
            <Reveal delay={260} variant="left">
              {/* The client's homepage text, from the "Sarvalaya – About Us" document. */}
              <p className="max-w-xl text-lg leading-relaxed text-cream">
                Sarvalaya brings you brass, copper and bronze pieces for every Telugu home: pooja sets, diyas, cookware, serveware, pelli sare items
                and thoughtful gifts. Part of the Rathod family business serving Vizag since 1977, trusted by 50,000+ customers, we offer real
                metal, clearly described, at the same price online and in our store.
              </p>
            </Reveal>
            <Reveal delay={400} variant="left" className="mt-1 flex flex-wrap gap-3.5">
              <Button href="/shop?category=god-idols">Explore Idols</Button>
              <Button href="/shop?category=pooja-essentials" variant="outline">
                Pooja Essentials
              </Button>
            </Reveal>
          </div>
          {/* Om mandala beside the hero text: switched off to see the hero without it. Uncomment to bring it back.
          <Reveal delay={300} variant="scale" className="flex min-w-0 flex-1 basis-[340px] justify-center">
            <div className="flex w-full justify-center" aria-hidden="true">
              <Image
                src="/assets/mandala.svg"
                alt=""
                width={420}
                height={420}
                priority
                className="h-auto w-full max-w-[420px] motion-safe:animate-[float_8s_ease-in-out_infinite]"
              />
            </div>
          </Reveal>
          */}
        </Container>
      </section>

      {/* "Shop by Category" tiles: switched off, the header already lists the categories.
      <section className="pt-16 sm:pt-20" aria-labelledby="categories-title">
        <Container>
          <SectionHeading reveal id="categories-title" eyebrow="EVERYTHING FOR YOUR MANDIR" title="Shop by Category" />
          <Suspense fallback={<ShelfSkeleton />}>
            <CategoryTiles />
          </Suspense>
        </Container>
      </section>
      */}

      <section id="idols" className="py-16 sm:py-20" aria-labelledby="idols-title">
        <Container>
          <SectionHeading
            reveal
            id="idols-title"
            eyebrow="DIVINE PRESENCE"
            title="Featured Idols"
            subtitle="Each murti is shaped, detailed and finished by hand, then blessed with care before it reaches you."
          />
          <Suspense fallback={<FeaturedGridSkeleton />}>
            <FeaturedGrid categories={["god-idols"]} />
          </Suspense>
          <Reveal className="mt-11 text-center">
            <Button href="/shop?category=god-idols" variant="outline">
              View All Idols
            </Button>
          </Reveal>
        </Container>
      </section>

      <section className="pb-16 sm:pb-20" aria-labelledby="arrivals-title">
        <Container>
          <SectionHeading reveal id="arrivals-title" eyebrow="JUST BLESSED" title="New Arrivals & Best Sellers" />
          <Suspense fallback={<ShelfSkeleton />}>
            <ArrivalsCarousel />
          </Suspense>
        </Container>
      </section>

      <Band aria-labelledby="occasion-title">
        <Container>
          <SectionHeading reveal id="occasion-title" eyebrow="FOR EVERY BLESSED MOMENT" title="Shop by Occasion" />
          <OccasionTiles occasions={occasions} />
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
      </Band>

      <section id="materials" className="bg-cream py-20 text-ink sm:py-24" aria-labelledby="materials-title">
        <Container>
          <SectionHeading
            reveal
            id="materials-title"
            tone="on-light"
            title="Crafted in Sacred Materials"
            subtitle="Choose the form that suits your home mandir."
          />
          <MaterialSwitcher
            materials={materials}
            image={{ url: "/assets/materials-banner.jpg", alt: "Brass, marble, panchdhatu and carved wood laid side by side" }}
          />
        </Container>
      </section>

      <section id="essentials" className="py-16 sm:py-20" aria-labelledby="essentials-title">
        <Container>
          <SectionHeading
            reveal
            id="essentials-title"
            title="Pooja Essentials"
            subtitle="Everything to complete your daily aarti and festival rituals."
          />
          <Suspense fallback={<ShelfSkeleton />}>
            <EssentialsShelf category="pooja-essentials" href="/shop?category=pooja-essentials" label="View all essentials" />
          </Suspense>
        </Container>
      </section>

      <Band aria-labelledby="sets-title">
        <Container>
          <SectionHeading
            reveal
            eyebrow="READY FOR YOUR MANDIR"
            title="Complete Mandir Sets"
            subtitle="Idol, lamp and pooja essentials, curated together so nothing is missing."
            id="sets-title"
          />
          <Suspense fallback={<ShelfSkeleton />}>
            <SetCards categories={["idol-sets", "pujan-kits"]} take={4} />
          </Suspense>
          <Reveal className="mt-11 text-center">
            <Button href="/shop?category=idol-sets" variant="outline">
              View All Sets
            </Button>
          </Reveal>
        </Container>
      </Band>

      <section className="bg-band px-6 py-8 text-center" aria-label="Today’s mantra">
        <Reveal variant="blur">
          <p className="text-[13px] tracking-[0.3em] text-gold">TODAY’S MANTRA</p>
          <p className="mt-2 font-serif text-4xl font-bold text-cream">ॐ गं गणपतये नमः</p>
          <p className="mt-1 text-base text-cream">Salutations to Lord Ganesha, remover of obstacles.</p>
        </Reveal>
      </section>

      <Band compact aria-label="Shop by deity">
        <DeityStrip deities={deities} />
      </Band>

      <Band aria-labelledby="guides-title">
        <Container>
          <SectionHeading reveal id="guides-title" eyebrow="LEARN & WORSHIP" title="Pooja Guides" />
          <GuidesMagazine guides={guides} image={{ url: "/assets/mandir-starter.jpg", alt: "Small brass Ganesha on a wooden shrine with a diya and bell" }} />
        </Container>
      </Band>

      <section className="py-16 sm:py-24" aria-labelledby="reviews-title">
        <Container>
          <SectionHeading reveal id="reviews-title" title="Voices of Devotees" subtitle="Words from families who worship with us." />
          <QuoteCarousel quotes={voices} />
        </Container>
      </section>

      <Band aria-labelledby="faq-title">
        <Container>
          <SectionHeading reveal id="faq-title" title="Questions, Answered" />
          <FaqList faqs={faqs} />
        </Container>
      </Band>

      <section id="festival" className="festival-band px-6 py-20 text-center" aria-labelledby="festival-title">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-4">
          <Reveal>
            <p className="text-[13px] tracking-[0.3em]">FESTIVAL COLLECTION</p>
          </Reveal>
          <RevealWords as="h2" id="festival-title" text="Celebrate Every Festival with Grace" className="font-serif text-4xl font-bold sm:text-5xl" />
          <Reveal delay={250}>
            <p className="text-lg leading-relaxed">
              Diwali, Ganesh Chaturthi, Navratri and more: curated idol and pooja sets, ready for the occasion.
            </p>
          </Reveal>
          <Reveal delay={400} variant="pop">
            <Link href="/festivals" className="inline-flex min-h-11 items-center justify-center bg-ground px-7 font-semibold tracking-[0.05em] text-gold">
              Shop by Festival
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="py-16 text-center sm:pt-[5.5rem] sm:pb-0" aria-labelledby="newsletter-title">
        <Container>
          <div className="rounded-[4px] border border-gold bg-ground px-6 py-14">
            <SectionHeading
              reveal
              id="newsletter-title"
              title="Receive Daily Blessings"
              subtitle="Festival dates, new arrivals and a thought for your morning pooja, in your inbox."
            />
            <Reveal delay={400} variant="scale">
              <NewsletterForm />
            </Reveal>
          </div>
        </Container>
      </section>
    </>
  );
}
