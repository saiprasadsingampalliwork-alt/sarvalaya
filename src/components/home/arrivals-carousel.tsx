import { CarouselTrack, ShelfTabs } from "@/components/home/carousel";
import { HomeProductCard } from "@/components/home/home-product-card";
import { getHomeShelf, getNewestProducts, getProductsByBadge, type ProductCard } from "@/lib/catalog";

/** Badged products first, then other products to fill the row, without repeats. */
function fill(badged: ProductCard[], others: ProductCard[], count: number) {
  const ids = new Set(badged.map((product) => product.id));
  return [...badged, ...others.filter((product) => !ids.has(product.id))].slice(0, count);
}

/**
 * New Arrivals & Best Sellers as two tabs, each a sideways-scrolling row of cards.
 * Each tab leads with products carrying its badge ("NEW" / "BEST SELLER") and is topped up
 * with other products (the newest pieces, and pieces from the chosen categories), so the row is
 * always full. The tab names, categories and row length are set in the staff panel.
 */
export async function ArrivalsCarousel({ count, categories, newLabel, bestLabel }: { count: number; categories: string[]; newLabel: string; bestLabel: string }) {
  const [newest, bestSellers, fillers, newestAll] = await Promise.all([
    getProductsByBadge("NEW", count),
    getProductsByBadge("BEST SELLER", count),
    categories.length ? getHomeShelf(categories, 0, count) : getNewestProducts(count),
    getNewestProducts(count),
  ]);

  const track = (label: string, products: ProductCard[]) => (
    <CarouselTrack label={label}>
      {products.map((product) => (
        <HomeProductCard key={product.id} product={product} />
      ))}
    </CarouselTrack>
  );

  return (
    <ShelfTabs
      tabs={[
        { id: "new", label: newLabel, content: track(newLabel, fill(newest, newestAll, count)) },
        { id: "best", label: bestLabel, content: track(bestLabel, fill(bestSellers, fillers, count)) },
      ]}
    />
  );
}
