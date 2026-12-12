import { getSettings } from "@/lib/settings";
import { Suspense, type CSSProperties } from "react";
import { Sketch } from "@/app/(store)/about/sketches";
import { HomeProductCard } from "@/components/home/home-product-card";
import { LogoLoader } from "@/components/logo-loader";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCartLines } from "@/lib/cart";
import { getNewestProducts, getProductsByBadge } from "@/lib/catalog";
import { RecentlyViewed } from "@/components/saved/recently-viewed";
import { CartView, type CartLine } from "./cart-view";

export const metadata = {
  title: "Cart",
};

export default function CartPage() {
  return (
    <Container className="py-10 sm:py-16">
      <SectionHeading as="h1" align="left" title="Cart" />
      <Suspense fallback={<LogoLoader label="Loading your cart" />}>
        <CartContents />
      </Suspense>
    </Container>
  );
}

async function CartContents() {
  const [lines, { business, store }] = await Promise.all([getCartLines(), getSettings()]);

  if (lines.length === 0) return <EmptyCart />;

  const view: CartLine[] = lines.map((line) => ({
    id: line.id,
    slug: line.product.slug,
    name: line.product.name,
    meta: [line.size ? `Size ${line.size}` : line.product.sizeLabel, line.product.material].filter(Boolean).join(" · "),
    pricePaise: line.unitPricePaise,
    stock: line.stock,
    quantity: line.quantity,
    image: line.image ? { url: line.image.url, alt: line.image.alt } : null,
  }));

  return (
    <>
      <CartView lines={view} freeShippingPaise={business.freeShippingThresholdPaise} city={store.city} />
      <RecentlyViewed exclude={view.map((line) => line.slug)} className="mt-20 border-t border-line pt-14" />
    </>
  );
}

/** An empty cart: a diya sketch that draws itself in, a way back to the shop, and three popular pieces. */
async function EmptyCart() {
  const bestSellers = await getProductsByBadge("BEST SELLER", 3);
  const fill = bestSellers.length < 3 ? await getNewestProducts(6) : [];
  const popular = [...bestSellers, ...fill.filter((product) => !bestSellers.some((best) => best.id === product.id))].slice(0, 3);

  return (
    <div className="mt-6">
      <div className="flex flex-col items-center text-center">
        <Sketch name="lamps" label="A line drawing of lit brass diyas" className="w-full max-w-[22rem] text-gold" />
        <p className="cart-enter mt-4 font-serif text-3xl font-bold text-cream sm:text-4xl" style={{ "--i": 1 } as CSSProperties}>
          Your cart is empty
        </p>
        <p className="cart-enter mt-3 max-w-md text-cream/75" style={{ "--i": 2 } as CSSProperties}>
          Idols, diyas and pooja essentials in brass, copper and bronze are waiting in the shop.
        </p>
        <div className="cart-enter mt-7" style={{ "--i": 3 } as CSSProperties}>
          <Button href="/shop">Browse the shop</Button>
        </div>
      </div>

      {popular.length > 0 ? (
        <section aria-labelledby="popular-title" className="mt-20">
          <h2 id="popular-title" className="font-serif text-3xl font-bold text-cream">
            Popular with our customers
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((product, index) => (
              <li key={product.id} className="cart-enter" style={{ "--i": index + 4 } as CSSProperties}>
                <HomeProductCard product={product} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <RecentlyViewed className="mt-20 border-t border-line pt-14" />
    </div>
  );
}
