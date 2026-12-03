import { Reveal, type RevealVariant } from "@/components/motion/reveal";
import { HomeProductCard } from "@/components/home/home-product-card";
import { getHomeShelf } from "@/lib/catalog";

const shelfGrid = "mt-11 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 min-[720px]:grid-cols-3 min-[1100px]:grid-cols-5";

export function ShelfSkeleton() {
  return (
    <ul className={shelfGrid} aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <li key={index} className="aspect-[3/4] animate-pulse rounded-[4px] bg-band" />
      ))}
    </ul>
  );
}

export async function ProductShelf({
  categories,
  skip = 0,
  take = 5,
  reveal = false,
  variant = "up",
}: {
  /** Category slugs; top-level slugs include their subcategories. */
  categories: string[];
  skip?: number;
  take?: number;
  /** Cards rise into view one after another when the shelf scrolls into the page. */
  reveal?: boolean;
  variant?: RevealVariant;
}) {
  const products = await getHomeShelf(categories, skip, take);

  if (products.length === 0) {
    return <p className="mt-11 text-center text-cream">The shop has no pieces in this collection yet.</p>;
  }

  return (
    <ul className={shelfGrid}>
      {products.map((product, index) => (
        <li key={product.id}>
          {reveal ? (
            <Reveal delay={index * 90} variant={variant} className="h-full">
              <HomeProductCard product={product} />
            </Reveal>
          ) : (
            <HomeProductCard product={product} />
          )}
        </li>
      ))}
    </ul>
  );
}
