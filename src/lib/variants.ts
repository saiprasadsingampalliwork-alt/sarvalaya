import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/**
 * Product sizes ("variants"). Every product has at least one; each has its own price, stock and,
 * optionally, its own photos. A product with one size looks exactly as before: no size picker.
 */

/** The label used when a piece comes in one size that needs no name. */
export const ONE_SIZE = "One size";

type Db = Pick<PrismaClient | Prisma.TransactionClient, "product" | "productVariant">;

/**
 * Copies the sizes' summary onto the product: the lowest price (and that size's MRP), the stock
 * of all sizes together, and the size names. The shop sorts, filters and shows cards from these.
 * Call it after any change to a product's sizes or their stock.
 */
export async function syncProductSummary(db: Db, productId: string) {
  const variants = await db.productVariant.findMany({ where: { productId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  if (variants.length === 0) return;
  const cheapest = variants.reduce((best, variant) => (variant.pricePaise < best.pricePaise ? variant : best));
  const labels = variants.map((variant) => variant.sizeLabel).filter((label) => label !== ONE_SIZE);
  await db.product.update({
    where: { id: productId },
    data: {
      pricePaise: cheapest.pricePaise,
      mrpPaise: cheapest.mrpPaise,
      stock: variants.reduce((sum, variant) => sum + Math.max(0, variant.stock), 0),
      sizeLabel: labels.length ? labels.join(" / ") : null,
    },
  });
}

/** "₹2,499" for one size or equal prices, "From ₹2,499" when sizes differ. */
export function hasPriceRange(variants: readonly { pricePaise: number }[]) {
  return new Set(variants.map((variant) => variant.pricePaise)).size > 1;
}

/** "Lord Ganesha (8 inch)", or just the name for a piece in one size. */
export function withSize(name: string, size: string | null | undefined) {
  return size && size !== ONE_SIZE ? `${name} (${size})` : name;
}
