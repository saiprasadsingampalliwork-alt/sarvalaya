"use client";

import Link from "next/link";
import { Heart } from "@/components/saved/wishlist-button";
import { useSavedList } from "@/lib/saved-items";

/** The heart in the header, with how many pieces are saved. */
export function WishlistLink() {
  const count = useSavedList("wishlist").length;
  return (
    <Link href="/wishlist" className="relative inline-flex size-11 items-center justify-center text-gold hover:text-cream" aria-label={`Wishlist, ${count} ${count === 1 ? "piece" : "pieces"}`}>
      <Heart filled={false} className="size-[22px]" />
      {count > 0 ? (
        <span className="brand-fill absolute top-0.5 right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron px-1 text-[11px] leading-none font-semibold text-on-saffron" aria-hidden="true">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}

/** "Wishlist (3)" for the phone menu. */
export function WishlistMenuLink({ onNavigate }: { onNavigate?: () => void }) {
  const count = useSavedList("wishlist").length;
  return (
    <Link href="/wishlist" onClick={onNavigate} className="flex min-h-11 items-center gap-3 text-cream hover:text-gold">
      <Heart filled={false} className="size-5 text-gold" />
      Wishlist{count > 0 ? ` (${count})` : ""}
    </Link>
  );
}
