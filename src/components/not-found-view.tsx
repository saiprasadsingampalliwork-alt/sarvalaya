import Link from "next/link";
import { Suspense } from "react";
import { Sketch } from "@/app/(store)/about/sketches";
import { SearchForm } from "@/components/search/search-form";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getCategoryTree } from "@/lib/catalog";
import { categoryHref } from "@/lib/shop-params";

/**
 * A "not found" page that helps the customer carry on: a search box, the main categories and
 * the way home, under the line drawing of a lit diya.
 */
export function NotFoundView({ title, text }: { title: string; text: string }) {
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <Sketch name="lamps" label="A line drawing of lit brass diyas" className="w-full max-w-[16rem] text-gold" />
        <p className="mt-4 text-sm font-semibold tracking-[0.2em] text-gold uppercase">Page not found</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-lg text-lg leading-relaxed text-cream/80">{text}</p>
        <SearchForm id="not-found-q" className="mt-8" />
        <Suspense fallback={null}>
          <CategoryLinks />
        </Suspense>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Button href="/shop">Browse the shop</Button>
          <Button href="/" variant="outline">
            Go to the home page
          </Button>
        </div>
      </div>
    </Container>
  );
}

async function CategoryLinks() {
  const categories = await getCategoryTree();
  if (categories.length === 0) return null;
  return (
    <nav aria-label="Categories" className="mt-6">
      <ul className="flex flex-wrap justify-center gap-2">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={categoryHref(category.slug)} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-cream hover:border-gold hover:text-gold">
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
