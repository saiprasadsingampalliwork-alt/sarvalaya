import { CarouselTrack, ShelfTabs } from "@/components/home/carousel";
import { HomeProductCard } from "@/components/home/home-product-card";
import { getHomeShelf, getNewestProducts, getProductsByBadge, type ProductCard } from "@/lib/catalog";

const ROW_SIZE = 10;

/** Badged products first, then other products to fill the row, without repeats. */
function fill(badged: ProductCard[], others: ProductCard[]) {
  const ids = new Set(badged.map((product) => product.id));
  return [...badged, ...others.filter((product) => !ids.has(product.id))].slice(0, ROW_SIZE);
}

/**
 * New Arrivals & Best Sellers as two tabs, each a sideways-scrolling row of cards.
 * Each tab leads with products carrying its badge ("NEW" / "BEST SELLER") and is topped up
 * with other products, so the row is always full.
 */
export async function ArrivalsCarousel() {
  const [newest, bestSellers, idols, newestAll] = await Promise.all([
    getProductsByBadge("NEW", ROW_SIZE),
    getProductsByBadge("BEST SELLER", ROW_SIZE),
    getHomeShelf(["god-idols"], 0, ROW_SIZE),
    getNewestProducts(ROW_SIZE),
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
        { id: "new", label: "New arrivals", content: track("New arrivals", fill(newest, newestAll)) },
        { id: "best", label: "Best sellers", content: track("Best sellers", fill(bestSellers, idols)) },
      ]}
    />
  );
}
