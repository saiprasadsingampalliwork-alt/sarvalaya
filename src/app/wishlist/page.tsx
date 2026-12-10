import type { Metadata } from "next";
import { WishlistView } from "@/components/saved/wishlist-view";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: true } };

export default function WishlistPage() {
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">Your wishlist</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-cream/80">Pieces you saved with the heart. They are kept in this browser, so you can come back to them later.</p>
      <WishlistView />
    </Container>
  );
}
