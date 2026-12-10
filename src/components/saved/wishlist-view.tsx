"use client";

import { HomeProductCard } from "@/components/home/home-product-card";
import { useSavedProducts } from "@/components/saved/use-saved-products";
import { Button } from "@/components/ui/button";
import { LogoLoader } from "@/components/logo-loader";
import { useSavedList } from "@/lib/saved-items";

/** The saved pieces as cards (each with its heart to remove it and a button to add it to the cart). */
export function WishlistView() {
  const slugs = useSavedList("wishlist");
  const { products, loading } = useSavedProducts(slugs);

  if (loading) return <LogoLoader label="Loading your wishlist" />;

  if (products.length === 0) {
    return (
      <div className="mt-10 border border-line bg-band px-6 py-10 sm:px-10">
        <h2 className="font-serif text-3xl font-bold text-cream">Nothing saved yet</h2>
        <p className="mt-3 max-w-md leading-relaxed text-cream/85">Tap the heart on any piece to keep it here while you decide.</p>
        <Button href="/shop" className="mt-6">
          Browse the shop
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="mt-6 text-sm text-cream" role="status">
        {products.length} {products.length === 1 ? "piece" : "pieces"} saved
      </p>
      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5">
        {products.map((product) => (
          <li key={product.id}>
            <HomeProductCard product={product} />
          </li>
        ))}
      </ul>
    </>
  );
}
