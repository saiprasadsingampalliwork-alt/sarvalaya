"use client";

import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { toggleSaved, useSavedList } from "@/lib/saved-items";

/**
 * The heart that saves a piece to the wishlist. `card` is the round button on a product photo;
 * `inline` is the labelled button on the product page.
 */
export function WishlistButton({ slug, name, variant = "card", className }: { slug: string; name: string; variant?: "card" | "inline"; className?: string }) {
  const saved = useSavedList("wishlist").includes(slug);
  const { showToast } = useToast();

  const onClick = () => {
    const now = toggleSaved("wishlist", slug);
    showToast(now ? `${name} saved to your wishlist.` : `${name} removed from your wishlist.`);
  };

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        className={cn("inline-flex min-h-11 items-center gap-2 text-cream hover:text-gold", className)}
      >
        <Heart filled={saved} className="size-5 text-gold" />
        {saved ? "Saved to wishlist" : "Save to wishlist"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        "wishlist-heart inline-flex size-11 items-center justify-center rounded-full bg-card/90 text-price shadow-[0_4px_14px_-6px_rgb(0_0_0/0.5)] backdrop-blur-sm transition-transform hover:scale-105",
        className,
      )}
    >
      <Heart filled={saved} className="size-[22px]" />
    </button>
  );
}

export function Heart({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn(filled && "wishlist-pop", className)} aria-hidden="true">
      <path
        d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.6 4.4 7 4.2c2-.1 3.6 1 5 2.8 1.4-1.8 3-2.9 5-2.8 3.4.2 5.3 3.4 4.2 6.7-1.6 4.8-9.2 9.4-9.2 9.4Z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}
