import { HomeProductCard } from "@/components/home/home-product-card";
import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/cn";
import { getSectionProducts } from "@/lib/home-content";
import type { ProductPick } from "@/lib/home-sections";

/**
 * Featured Idols: one large card (2×2) and four small cards beside it on desktop.
 * On smaller screens it becomes a 2-column grid with the large card full width.
 *
 * Shows the pieces picked in the staff panel (Homepage › Featured Idols) first, topped up from
 * the chosen categories when fewer than five are picked.
 */
export async function FeaturedGrid({ pick }: { pick: ProductPick }) {
  const products = await getSectionProducts(pick, 5);
  if (products.length === 0) {
    return <p className="mt-11 text-center text-cream">The shop has no pieces in this collection yet.</p>;
  }

  return (
    <ul className="mt-11 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 xl:gap-5">
      {products.map((product, index) => (
        <li key={product.id} className={cn(index === 0 && "min-[480px]:col-span-2 lg:row-span-2")}>
          <Reveal delay={index * 90} variant={index === 0 ? "scale" : "up"} className="h-full">
            <HomeProductCard product={product} featured={index === 0} />
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

export function FeaturedGridSkeleton() {
  return (
    <ul className="mt-11 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <li key={index} className={cn("aspect-[3/4] animate-pulse rounded-[4px] bg-band", index === 0 && "min-[480px]:col-span-2 lg:row-span-2 lg:aspect-auto")} />
      ))}
    </ul>
  );
}
