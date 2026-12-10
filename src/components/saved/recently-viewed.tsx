"use client";

import { useEffect } from "react";
import { HomeProductCard } from "@/components/home/home-product-card";
import { useSavedProducts } from "@/components/saved/use-saved-products";
import { SectionHeading } from "@/components/ui/section-heading";
import { addSaved, useSavedList } from "@/lib/saved-items";

/** Notes that this product was looked at (on the product page). Draws nothing. */
export function TrackRecentlyViewed({ slug }: { slug: string }) {
  useEffect(() => addSaved("recent", slug), [slug]);
  return null;
}

/**
 * "Recently viewed": the last pieces looked at in this browser, newest first, leaving out
 * `exclude` (the piece on screen) and `hide` (for example what is already in the cart).
 * Draws nothing until there is something to show.
 */
export function RecentlyViewed({ exclude = [], className }: { exclude?: readonly string[]; className?: string }) {
  const recent = useSavedList("recent");
  const slugs = recent.filter((slug) => !exclude.includes(slug)).slice(0, 4);
  const { products } = useSavedProducts(slugs);
  if (products.length === 0) return null;

  return (
    <section className={className} aria-labelledby="recent-title">
      <SectionHeading id="recent-title" align="left" eyebrow="PICK UP WHERE YOU LEFT OFF" title="Recently viewed" />
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
        {products.map((product) => (
          <li key={product.id}>
            <HomeProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
