"use client";

import { useEffect, useState } from "react";
import type { ProductCard } from "@/lib/catalog";

/**
 * The product cards for a list of slugs, fetched from /api/products. `loading` is true until
 * the first answer for the current list arrives.
 */
export function useSavedProducts(slugs: readonly string[]) {
  const key = slugs.join(",");
  const [state, setState] = useState<{ key: string; products: ProductCard[] } | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/products?slugs=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((response) => (response.ok ? (response.json() as Promise<ProductCard[]>) : []))
      .then((products) => setState({ key, products }))
      .catch(() => {
        // Aborted by a newer list, or offline.
      });
    return () => controller.abort();
  }, [key]);

  if (!key) return { products: [] as ProductCard[], loading: false };
  // While a changed list loads, keep showing the cards still in it (so removing one is instant).
  const products = (state?.products ?? []).filter((product) => slugs.includes(product.slug));
  return { products, loading: state?.key !== key && products.length === 0 };
}
