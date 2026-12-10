import type { ReactNode } from "react";
import Link from "next/link";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import { CtaLink, HeadingText, IconBadge, MenuItemLink } from "@/components/ui/menu-link";
import { findCategory, type CategoryNode, type FestivalItem } from "@/lib/catalog";
import { hasActiveFilters, shopHref, sortLabels, type ShopFilters } from "@/lib/shop-params";
import { cn } from "@/lib/cn";

type Facets = {
  categories: CategoryNode[];
  festivals: FestivalItem[];
  deities: string[];
  materials: string[];
  sizes: string[];
};

const eyebrow = "text-xs font-semibold tracking-[0.18em] text-gold uppercase";

/**
 * Shop filters, styled like the header's Shop panel: serif headings with icons, and plain
 * links that grow and get a gold line on hover. `framed` draws the panel border for the sidebar;
 * the mobile drawer already has its own frame.
 */
export function ShopFilters({
  filters,
  facets,
  idPrefix,
  framed = false,
}: {
  filters: ShopFilters;
  facets: Facets;
  idPrefix: string;
  framed?: boolean;
}) {
  const facetGroups = [
    { key: "deity", title: "Deity", values: facets.deities, current: filters.deity },
    { key: "material", title: "Material", values: facets.materials, current: filters.material },
    { key: "size", title: "Size", values: facets.sizes, current: filters.size },
  ] as const;

  return (
    <div className={cn("flex flex-col divide-y divide-line", framed && "border border-line bg-cream/[0.04]")}>
      <div className="flex min-h-14 items-center justify-between gap-3 px-5">
        <p className={eyebrow}>Refine</p>
        {/* The drawer has its own Clear all in its footer. */}
        {hasActiveFilters(filters) && idPrefix !== "drawer" ? (
          <Link href="/shop" className="inline-flex min-h-11 items-center text-sm text-cream underline-offset-4 hover:text-gold hover:underline">
            Clear all
          </Link>
        ) : null}
      </div>

      <Section>
        <CategoryFilter filters={filters} categories={facets.categories} />
      </Section>

      {facets.festivals.length > 0 ? (
        <Section>
          <CollapsibleSection icon="festivals" title="Festivals" open={Boolean(filters.festival)}>
            <ul>
              {facets.festivals.map((festival) => (
                <li key={festival.slug}>
                  <MenuItemLink
                    href={shopHref(filters, { festival: filters.festival === festival.slug ? null : festival.slug }, true)}
                    selected={filters.festival === festival.slug}
                  >
                    {festival.name}
                  </MenuItemLink>
                </li>
              ))}
            </ul>
          </CollapsibleSection>
        </Section>
      ) : null}

      {facetGroups.map((group) =>
        group.values.length > 0 ? (
          <Section key={group.key}>
            <CollapsibleSection icon={group.key} title={group.title} open={Boolean(group.current)}>
              <ul>
                {group.values.map((value) => (
                  <li key={value}>
                    <MenuItemLink
                      href={shopHref(filters, { [group.key]: group.current === value ? null : value }, true)}
                      selected={group.current === value}
                    >
                      {value}
                    </MenuItemLink>
                  </li>
                ))}
              </ul>
            </CollapsibleSection>
          </Section>
        ) : null,
      )}

      <Section>
        <form method="get" action="/shop" className="flex flex-col gap-3">
          <p className={eyebrow}>Price (₹)</p>
          {filters.category ? <input type="hidden" name="category" value={filters.category} /> : null}
          {filters.festival ? <input type="hidden" name="festival" value={filters.festival} /> : null}
          {filters.deity ? <input type="hidden" name="deity" value={filters.deity} /> : null}
          {filters.material ? <input type="hidden" name="material" value={filters.material} /> : null}
          {filters.size ? <input type="hidden" name="size" value={filters.size} /> : null}
          {filters.sort !== "featured" ? <input type="hidden" name="sort" value={filters.sort} /> : null}
          <div className="grid grid-cols-2 gap-3">
            <PriceInput id={`${idPrefix}-min`} name="min" label="Min" value={filters.min} />
            <PriceInput id={`${idPrefix}-max`} name="max" label="Max" value={filters.max} />
          </div>
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center border border-gold px-4 text-[15px] font-semibold text-gold transition-colors duration-200 hover:bg-gold hover:text-ground"
          >
            Apply price
          </button>
        </form>
      </Section>
    </div>
  );
}

function Section({ children }: { children: ReactNode }) {
  return <div className="px-5 py-4">{children}</div>;
}

function PriceInput({ id, name, label, value }: { id: string; name: string; label: string; value?: number }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-cream" htmlFor={id}>
      {label}
      <input
        id={id}
        name={name}
        inputMode="numeric"
        defaultValue={value ?? ""}
        placeholder="₹"
        className="min-h-11 w-full border border-line bg-ground/60 px-3 text-cream placeholder:text-cream/50 focus:border-gold"
      />
    </label>
  );
}

function CategoryFilter({ filters, categories }: { filters: ShopFilters; categories: CategoryNode[] }) {
  const match = findCategory(categories, filters.category);

  if (!match) {
    return (
      <>
        <p className={cn(eyebrow, "mb-1")}>Categories</p>
        <ul>
          {categories.map((category) => (
            <li key={category.slug}>
              <Link
                href={shopHref(filters, { category: category.slug, deity: null, material: null, size: null }, true)}
                className="group/heading flex min-h-12 items-center gap-3 font-serif text-xl font-bold text-gold"
              >
                <IconBadge slug={category.slug} />
                <HeadingText>{category.name}</HeadingText>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const { top } = match;
  return (
    <>
      <Link
        href={shopHref(filters, { category: top.slug }, true)}
        className="group/heading flex min-h-11 items-center gap-3 font-serif text-xl font-bold text-gold"
      >
        <IconBadge slug={top.slug} />
        <HeadingText>{top.name}</HeadingText>
      </Link>
      <ul className="mt-1 pl-11">
        <li>
          <MenuItemLink href={shopHref(filters, { category: top.slug }, true)} selected={filters.category === top.slug}>
            All {top.name}
          </MenuItemLink>
        </li>
        {top.children.map((child) => (
          <li key={child.slug}>
            <MenuItemLink
              href={shopHref(filters, { category: filters.category === child.slug ? top.slug : child.slug }, true)}
              selected={filters.category === child.slug}
            >
              {child.name}
            </MenuItemLink>
          </li>
        ))}
      </ul>
      <CtaLink arrow="←" href={shopHref(filters, { category: null, deity: null, material: null, size: null }, true)} className="mt-2 text-sm">
        All categories
      </CtaLink>
    </>
  );
}

/** Sort options as text links; the current one is gold with a gold underline, like the header nav. */
export function ShopSort({ filters }: { filters: ShopFilters }) {
  return (
    <nav aria-label="Sort" className="flex flex-wrap items-center gap-x-5 gap-y-1">
      <span className={eyebrow}>Sort by</span>
      {(Object.keys(sortLabels) as Array<keyof typeof sortLabels>).map((sort) => {
        const selected = filters.sort === sort;
        return (
          <Link
            key={sort}
            href={shopHref(filters, { sort }, true)}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center border-b-2 text-[15px] transition-colors duration-200",
              selected ? "border-gold font-semibold text-gold" : "border-transparent text-cream hover:border-gold/50 hover:text-gold",
            )}
          >
            {sortLabels[sort]}
          </Link>
        );
      })}
    </nav>
  );
}
