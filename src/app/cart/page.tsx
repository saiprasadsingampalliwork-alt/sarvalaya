import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCartLines } from "@/lib/cart";
import { formatINR } from "@/lib/format-inr";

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
  const lines = await getCartLines();

  if (lines.length === 0) {
    return (
      <div className="mt-8">
        <p className="text-cream">Your cart is empty.</p>
        <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center text-gold">
          Continue to the shop
        </Link>
      </div>
    );
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.product.pricePaise * line.quantity, 0);

  return (
    <div className="mt-8 max-w-3xl">
      <ul className="divide-y divide-line border-y border-line">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <Link href={`/product/${line.product.slug}`} className="font-serif text-2xl text-cream hover:text-gold">
                {line.product.name}
              </Link>
              <p className="text-sm text-cream">Quantity {line.quantity}</p>
            </div>
            <p className="font-serif text-2xl text-gold">{formatINR(line.product.pricePaise * line.quantity)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 flex items-baseline justify-between text-cream">
        <span>Subtotal</span>
        <span className="font-serif text-3xl text-gold">{formatINR(subtotalPaise)}</span>
      </p>
    </div>
  );
}
