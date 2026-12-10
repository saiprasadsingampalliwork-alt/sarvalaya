import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { SearchForm } from "@/components/search/search-form";
import { ProductCard } from "@/components/shop/product-card";
import { Container } from "@/components/ui/container";
import { getCategoryTree, getProductCardsByIds, getProductsByBadge } from "@/lib/catalog";
import { cleanQuery, getSearchIndex, matchProducts, popularSearches } from "@/lib/search";
import { categoryHref } from "@/lib/shop-params";

type SearchPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Results pages are not worth indexing; the links on them still are.
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

// More than this is not a useful page of results for a catalogue this size.
const MAX_RESULTS = 60;

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense fallback={<LogoLoader label="Searching the shop" />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function SearchResults({ searchParams }: SearchPageProps) {
  const query = cleanQuery((await searchParams).q);
  const hits = query ? matchProducts(await getSearchIndex(), query) : [];
  const products = await getProductCardsByIds(hits.slice(0, MAX_RESULTS).map((hit) => hit.entry.id));
  const partial = hits.length > 0 && !hits[0].matchedAll;

  return (
    <>
      <h1 className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">
        {query ? (
          <>
            Results for <span className="text-gold">“{query}”</span>
          </>
        ) : (
          "Search the shop"
        )}
      </h1>
      <SearchForm defaultValue={query} className="mt-6" />

      {query && products.length > 0 ? (
        <>
          <p className="mt-6 text-sm text-cream" role="status">
            {partial
              ? `Nothing matched every word, so here ${products.length === 1 ? "is the piece" : `are ${products.length} pieces`} that match some of them.`
              : `${products.length} ${products.length === 1 ? "piece" : "pieces"} found.`}
          </p>
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <NoResults query={query} />
      )}
    </>
  );
}

/** Nothing typed, or nothing found: ways to carry on instead of a dead end. */
async function NoResults({ query }: { query: string }) {
  const [categories, popular] = await Promise.all([getCategoryTree(), getProductsByBadge("BEST SELLER", 4)]);

  return (
    <div className="mt-10">
      {query ? (
        <div role="status">
          <h2 className="font-serif text-3xl font-bold text-cream">Nothing found for “{query}”</h2>
          <p className="mt-3 max-w-xl leading-relaxed text-cream/85">
            Try another spelling or a shorter word, like the deity’s name. Or tell us what you are looking for, and the family will
            help you find it.{" "}
            <Link href="/contact" className="text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold">
              Contact us
            </Link>
          </p>
        </div>
      ) : null}

      <h2 className="mt-10 text-sm font-semibold tracking-[0.2em] text-gold uppercase">Popular searches</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {popularSearches.map((term) => (
          <li key={term}>
            <Link href={`/search?q=${encodeURIComponent(term)}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-cream hover:border-gold hover:text-gold">
              {term}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-sm font-semibold tracking-[0.2em] text-gold uppercase">Browse by category</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link href={categoryHref(category.slug)} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-cream hover:border-gold hover:text-gold">
              {category.name}
            </Link>
          </li>
        ))}
      </ul>

      {popular.length > 0 ? (
        <>
          <h2 className="mt-12 font-serif text-3xl font-bold text-cream">Popular with our customers</h2>
          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:gap-5">
            {popular.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
