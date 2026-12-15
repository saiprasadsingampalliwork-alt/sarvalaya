import { cacheLife, cacheTag } from "next/cache";
import { business } from "@/config/business";
import { prisma } from "@/lib/prisma";
import { ONE_SIZE } from "@/lib/variants";
import { parseShopFilters, type ShopFilters, type ShopSort } from "@/lib/shop-params";
import { Prisma } from "@/generated/prisma/client";

/** Cache tag for the category tree and festival list. Revalidate it when an admin edits them. */
export const CATALOG_TAG = "catalog";

// 12 fills whole rows at both 3 and 4 columns.
export const SHOP_PAGE_SIZE = 12;

const productCardSelect = {
  images: {
    // General photos of the piece first, before photos of one particular size.
    orderBy: [{ variantId: { sort: "asc" as const, nulls: "first" as const } }, { sortOrder: "asc" as const }],
    take: 1,
  },
  // Enough to show "From ₹…" and to send multi-size pieces to their page to pick a size.
  variants: { select: { pricePaise: true }, orderBy: { sortOrder: "asc" as const } },
} satisfies Prisma.ProductInclude;

export type ProductCard = Prisma.ProductGetPayload<{ include: typeof productCardSelect }>;

export type StockState = "in-stock" | "low-stock" | "sold-out";

export function stockState(stock: number): StockState {
  if (stock <= 0) return "sold-out";
  if (stock <= business.lowStockThreshold) return "low-stock";
  return "in-stock";
}

export function stockLabel(stock: number) {
  const state = stockState(stock);
  if (state === "sold-out") return "Sold out";
  if (state === "low-stock") return "Low stock";
  return "In stock";
}

function orderBy(sort: ShopSort): Prisma.ProductOrderByWithRelationInput[] {
  if (sort === "price-asc") return [{ pricePaise: "asc" }, { slug: "asc" }];
  if (sort === "price-desc") return [{ pricePaise: "desc" }, { slug: "asc" }];
  if (sort === "newest") return [{ createdAt: "desc" }, { slug: "asc" }];
  return [{ createdAt: "asc" }, { slug: "asc" }];
}

export function productWhere(filters: ShopFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { isActive: true, category: { isActive: true } };

  if (filters.category) {
    where.category = { isActive: true, OR: [{ slug: filters.category }, { parent: { slug: filters.category } }] };
  }
  if (filters.festival) where.festivals = { some: { slug: filters.festival, isActive: true } };
  if (filters.deity) where.deity = { contains: filters.deity, mode: "insensitive" };
  if (filters.material) where.material = { equals: filters.material, mode: "insensitive" };
  if (filters.size) where.variants = { some: { sizeLabel: { equals: filters.size, mode: "insensitive" } } };

  if (filters.min != null || filters.max != null) {
    where.pricePaise = {
      ...(filters.min != null ? { gte: filters.min * 100 } : {}),
      ...(filters.max != null ? { lte: filters.max * 100 } : {}),
    };
  }

  return where;
}

export async function getShopPage(filters: ShopFilters) {
  const where = productWhere(filters);
  const total = await prisma.product.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / SHOP_PAGE_SIZE));
  const page = total === 0 ? 1 : Math.min(filters.page, pageCount);
  const skip = (page - 1) * SHOP_PAGE_SIZE;

  const products = await prisma.product.findMany({
    where,
    orderBy: orderBy(filters.sort),
    skip,
    take: SHOP_PAGE_SIZE,
    include: productCardSelect,
  });

  return { products, total, page, pageCount };
}

function uniqueSorted(values: Array<string | null>) {
  return [...new Set(values.flatMap((value) => (value ? value.split(",").map((part) => part.trim()) : [])).filter(Boolean))].sort(
    (left, right) => left.localeCompare(right),
  );
}

/** Products in any of the given categories (top-level slugs include their subcategories). */
export async function getHomeShelf(categorySlugs: string[], skip = 0, take = 5) {
  return prisma.product.findMany({
    where: {
      isActive: true,
      category: { OR: [{ slug: { in: categorySlugs } }, { parent: { slug: { in: categorySlugs } } }] },
    },
    orderBy: [{ createdAt: "asc" }, { slug: "asc" }],
    skip,
    take,
    include: productCardSelect,
  });
}

/** The lowest price and the biggest saving (whole percent off MRP) among the pieces a shop link shows. */
export type OfferFigures = { pricePaise: number | null; offPercent: number };

/** Offer figures for each shop link (e.g. "/shop?category=diyas-lamps"), in the same order. */
export async function getOfferFigures(hrefs: string[]): Promise<OfferFigures[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  return Promise.all(
    hrefs.map(async (href) => {
      const url = new URL(href, "https://shop.local");
      if (url.pathname !== "/shop") return { pricePaise: null, offPercent: 0 };
      const filters = parseShopFilters(Object.fromEntries(url.searchParams));
      const rows = await prisma.product.findMany({ where: productWhere(filters), select: { pricePaise: true, mrpPaise: true } });
      if (rows.length === 0) return { pricePaise: null, offPercent: 0 };
      const offPercent = Math.max(0, ...rows.map((row) => (row.mrpPaise && row.mrpPaise > row.pricePaise ? Math.floor(((row.mrpPaise - row.pricePaise) * 100) / row.mrpPaise) : 0)));
      return { pricePaise: Math.min(...rows.map((row) => row.pricePaise)), offPercent };
    }),
  );
}

/** Deity, material and size options for the products in the chosen category and festival. */
export async function getShopFacets(filters: ShopFilters) {
  const rows = await prisma.product.findMany({
    where: productWhere({ category: filters.category, festival: filters.festival, sort: "featured", page: 1 }),
    select: { deity: true, material: true, variants: { select: { sizeLabel: true } } },
  });

  return {
    deities: uniqueSorted(rows.map((row) => row.deity)),
    materials: uniqueSorted(rows.map((row) => row.material)),
    sizes: uniqueSorted(rows.flatMap((row) => row.variants.map((variant) => variant.sizeLabel)).filter((label) => label !== ONE_SIZE)),
  };
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
      category: { select: { slug: true, name: true, parent: { select: { slug: true, name: true } } } },
    },
  });
}

export async function getRelatedProducts(product: { id: string; categoryId: string; deity: string | null }) {
  const deityTokens = product.deity?.split(",").map((part) => part.trim()).filter(Boolean) ?? [];

  return prisma.product.findMany({
    where: {
      isActive: true,
      id: { not: product.id },
      OR: [
        ...deityTokens.map((token) => ({ deity: { contains: token, mode: "insensitive" as const } })),
        { categoryId: product.categoryId },
      ],
    },
    orderBy: [{ createdAt: "asc" }, { slug: "asc" }],
    take: 4,
    include: productCardSelect,
  });
}

export type CategoryNode = {
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  children: Array<{ slug: string; name: string }>;
};

/** Active top-level categories with their active subcategories, in display order. */
export async function getCategoryTree(): Promise<CategoryNode[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  return prisma.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      slug: true,
      name: true,
      description: true,
      imageUrl: true,
      children: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { slug: true, name: true },
      },
    },
  });
}

export type FestivalItem = { slug: string; name: string; description: string | null; imageUrl: string | null; imageFocus: string | null };

export async function getFestivals(): Promise<FestivalItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  return prisma.festival.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { slug: true, name: true, description: true, imageUrl: true, imageFocus: true },
  });
}

/** Finds a category slug in the tree. `top` is the top-level category it belongs to (itself if top-level). */
export function findCategory(tree: CategoryNode[], slug: string | undefined) {
  if (!slug) return undefined;
  for (const top of tree) {
    if (top.slug === slug) return { top, current: { slug: top.slug, name: top.name }, isTop: true };
    const child = top.children.find((item) => item.slug === slug);
    if (child) return { top, current: child, isTop: false };
  }
  return undefined;
}

/** Number of products on sale, for the About page. */
export async function getActiveProductCount() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  return prisma.product.count({ where: { isActive: true, category: { isActive: true } } });
}

/** Active products carrying a badge such as "NEW" or "BEST SELLER", for the home page tabs. */
export async function getProductsByBadge(badge: string, take = 8) {
  return prisma.product.findMany({
    where: { isActive: true, category: { isActive: true }, badge },
    orderBy: [{ createdAt: "desc" }, { slug: "asc" }],
    take,
    include: productCardSelect,
  });
}

/** The most recently added active products. */
export async function getNewestProducts(take = 10) {
  return prisma.product.findMany({
    where: { isActive: true, category: { isActive: true } },
    orderBy: [{ createdAt: "desc" }, { slug: "asc" }],
    take,
    include: productCardSelect,
  });
}

/** Product cards for the given ids, in the same order (used by search). */
export async function getProductCardsByIds(ids: string[]): Promise<ProductCard[]> {
  if (ids.length === 0) return [];
  const products = await prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, include: productCardSelect });
  const byId = new Map(products.map((product) => [product.id, product]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** Product cards for the given slugs, in the same order (wishlist and recently viewed). */
export async function getProductCardsBySlugs(slugs: string[]): Promise<ProductCard[]> {
  if (slugs.length === 0) return [];
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs }, isActive: true, category: { isActive: true } },
    include: productCardSelect,
  });
  const bySlug = new Map(products.map((product) => [product.slug, product]));
  return slugs.flatMap((slug) => bySlug.get(slug) ?? []);
}
