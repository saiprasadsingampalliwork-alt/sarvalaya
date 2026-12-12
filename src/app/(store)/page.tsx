import { connection } from "next/server";
import { Suspense } from "react";
import { HeroCarousel } from "@/components/home/hero-carousel";
import { HomeSectionView } from "@/components/home/home-section";
import { ShelfSkeleton } from "@/components/home/product-shelf";
// Used by the commented-out "Shop by Category" tiles below.
// import Image from "next/image";
// import Link from "next/link";
// import { Container } from "@/components/ui/container";
// import { SectionHeading } from "@/components/ui/section-heading";
import { getHomeContent } from "@/lib/home-content";
import { getSettings, sectionShowing } from "@/lib/settings";
import { getHeroSlides } from "@/lib/storefront";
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

/**
 * The sections after the hero, as arranged in the staff panel (Homepage). Read per visit, so a
 * section scheduled for a festival appears and disappears on time.
 */
async function HomeSections() {
  await connection();
  const [{ home }, content] = await Promise.all([getSettings(), getHomeContent()]);
  const now = new Date();
  return home.sections
    .filter((section) => sectionShowing(section, now))
    .map((section) => <HomeSectionView key={section.id} section={section} content={content[section.id]} />);
}

export default async function HomePage() {
  const slides = await getHeroSlides();

  return (
    <>
      {/* Banner of slides (photo, text, buttons); fills the first screen below the header. */}
      <HeroCarousel slides={slides} />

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

      <Suspense fallback={<ShelfSkeleton />}>
        <HomeSections />
      </Suspense>
    </>
  );
}
