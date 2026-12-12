import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FilterDrawer } from "@/components/shop/filter-drawer";
import { Pagination } from "@/components/shop/pagination";
import { ProductCard } from "@/components/shop/product-card";
import { ShopFilters, ShopSort } from "@/components/shop/shop-filters";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { findCategory, getCategoryTree, getFestivals, getShopFacets, getShopPage, SHOP_PAGE_SIZE } from "@/lib/catalog";
import { countActiveFilters, hasActiveFilters, parseShopFilters, shopHref, type ShopFilters as ShopFiltersValue } from "@/lib/shop-params";

export const metadata: Metadata = {
  title: "Shop",
  description: "Idols, pooja essentials, and mandir sets from Sarvalaya.",
};

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Container className="pt-6 pb-10 sm:pt-8 sm:pb-16">
      <Suspense
        fallback={<LogoLoader label="Loading the shop" />}
      >
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function ShopResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const requested = parseShopFilters(await searchParams);
  const [categories, festivals, facetValues, result] = await Promise.all([
    getCategoryTree(),
    getFestivals(),
    getShopFacets(requested),
    getShopPage(requested),
  ]);
  const facets = { categories, festivals, ...facetValues };
  const categoryMatch = findCategory(categories, requested.category);
  const festival = festivals.find((item) => item.slug === requested.festival);
  const title = [categoryMatch?.current.name, festival?.name].filter(Boolean).join(" · ") || "Shop";
  const subtitle = categoryMatch?.isTop ? (categoryMatch.top.description ?? undefined) : undefined;
  if (requested.page !== result.page) {
    redirect(shopHref({ ...requested, page: result.page }));
  }
  const filters = { ...requested, page: result.page };
  const { products, total, page, pageCount } = result;
  const start = total === 0 ? 0 : (page - 1) * SHOP_PAGE_SIZE + 1;
  const end = Math.min(page * SHOP_PAGE_SIZE, total);
  const filtersForPage = { ...filters, page };

  return (
    <>
      {categoryMatch && !categoryMatch.isTop ? (
        <nav aria-label="Breadcrumb" className="mb-3 text-sm text-cream">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/shop" className="inline-flex min-h-11 items-center hover:text-gold">
                Shop
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href={shopHref({ ...requested, page: 1 }, { category: categoryMatch.top.slug })} className="inline-flex min-h-11 items-center hover:text-gold">
                {categoryMatch.top.name}
              </Link>
            </li>
          </ol>
        </nav>
      ) : null}
      <SectionHeading as="h1" align="left" title={title} subtitle={subtitle} />
    <div className="mt-8 grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-10 2xl:grid-cols-[18rem_minmax(0,1fr)]">
      <FilterDrawer activeCount={countActiveFilters(filters)} total={total} clearHref="/shop">
        <ShopFilters filters={filters} facets={facets} idPrefix="drawer" />
      </FilterDrawer>
      <aside className="hidden lg:block" aria-label="Filters">
        <ShopFilters filters={filters} facets={facets} idPrefix="sidebar" framed />
      </aside>
      <div>
        <ShopSort filters={filtersForPage} />
        <p className="mt-4 text-sm text-cream" role="status">
          {total === 0 ? "No pieces" : `Showing ${start}–${end} of ${total}`}
        </p>
        {products.length === 0 ? (
          <div className="mt-8 border border-line bg-band px-6 py-10">
            <h2 className="font-serif text-3xl font-bold text-cream">
              {categoryMatch && !hasActiveFiltersBeyondCategory(filters) ? "Coming soon" : "Nothing matches these filters"}
            </h2>
            <p className="mt-3 max-w-md leading-relaxed text-cream">
              {categoryMatch && !hasActiveFiltersBeyondCategory(filters)
                ? "Pieces for this collection are on their way. Please check back soon."
                : hasActiveFilters(filters)
                  ? "Try another deity, material, or price."
                  : "The shop has no pieces yet."}
            </p>
            <Button href="/shop" variant="outline" className="mt-6">
              Clear filters
            </Button>
          </div>
        ) : (
          <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[87.5rem]:grid-cols-4 xl:gap-5">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
        <Pagination filters={filtersForPage} page={page} pageCount={pageCount} />
      </div>
    </div>
    </>
  );
}

function hasActiveFiltersBeyondCategory(filters: ShopFiltersValue) {
  return hasActiveFilters({ ...filters, category: undefined });
}
