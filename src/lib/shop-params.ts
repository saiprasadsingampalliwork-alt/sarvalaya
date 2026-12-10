import { z } from "zod";

export const shopSorts = ["featured", "price-asc", "price-desc", "newest"] as const;

export type ShopSort = (typeof shopSorts)[number];

export type ShopFilters = {
  /** Category slug; a top-level slug includes its subcategories. */
  category?: string;
  /** Festival slug. */
  festival?: string;
  deity?: string;
  material?: string;
  size?: string;
  min?: number;
  max?: number;
  sort: ShopSort;
  page: number;
};

const slugSchema = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const sortSchema = z.enum(shopSorts);
const labelSchema = z.string().trim().min(1).max(80);
const rupeeSchema = z.coerce.number().int().min(0).max(1_000_000);
const pageSchema = z.coerce.number().int().min(1).max(1_000);

export const sortLabels: Record<ShopSort, string> = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  newest: "Newest",
};

function first(value: string | string[] | undefined) {
  const entry = Array.isArray(value) ? value[0] : value;
  if (!entry) return undefined;
  const trimmed = entry.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseLabel(value: string | undefined) {
  if (!value) return undefined;
  const parsed = labelSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function parseSlug(value: string | undefined) {
  if (!value) return undefined;
  const parsed = slugSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function parseRupee(value: string | undefined) {
  if (!value) return undefined;
  const parsed = rupeeSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function parseShopFilters(searchParams: Record<string, string | string[] | undefined>): ShopFilters {
  const sortValue = first(searchParams.sort);
  const sortParsed = sortValue ? sortSchema.safeParse(sortValue) : undefined;
  const pageValue = first(searchParams.page);
  const pageParsed = pageValue ? pageSchema.safeParse(pageValue) : undefined;

  return {
    category: parseSlug(first(searchParams.category)),
    festival: parseSlug(first(searchParams.festival)),
    deity: parseLabel(first(searchParams.deity)),
    material: parseLabel(first(searchParams.material)),
    size: parseLabel(first(searchParams.size)),
    min: parseRupee(first(searchParams.min)),
    max: parseRupee(first(searchParams.max)),
    sort: sortParsed?.success ? sortParsed.data : "featured",
    page: pageParsed?.success ? pageParsed.data : 1,
  };
}

export function shopHref(
  filters: ShopFilters,
  patch: Partial<{ [Key in keyof ShopFilters]: ShopFilters[Key] | null }> = {},
  resetPage = false,
) {
  const next: ShopFilters = { ...filters, page: resetPage ? 1 : filters.page };

  (Object.keys(patch) as Array<keyof ShopFilters>).forEach((key) => {
    const value = patch[key];
    if (value === null || value === undefined) {
      delete next[key];
      return;
    }
    Object.assign(next, { [key]: value });
  });

  if (resetPage) next.page = 1;

  const params = new URLSearchParams();
  if (next.category) params.set("category", next.category);
  if (next.festival) params.set("festival", next.festival);
  if (next.deity) params.set("deity", next.deity);
  if (next.material) params.set("material", next.material);
  if (next.size) params.set("size", next.size);
  if (next.min != null) params.set("min", String(next.min));
  if (next.max != null) params.set("max", String(next.max));
  if (next.sort !== "featured") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));

  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

export function hasActiveFilters(filters: ShopFilters) {
  return Boolean(
    filters.category || filters.festival || filters.deity || filters.material || filters.size || filters.min != null || filters.max != null,
  );
}

/** How many filters are in use (a price range counts once). */
export function countActiveFilters(filters: ShopFilters) {
  return [
    filters.category,
    filters.festival,
    filters.deity,
    filters.material,
    filters.size,
    filters.min != null || filters.max != null ? "price" : undefined,
  ].filter(Boolean).length;
}

export function categoryHref(slug: string) {
  return `/shop?category=${slug}`;
}

export function festivalHref(slug: string) {
  return `/shop?festival=${slug}`;
}
