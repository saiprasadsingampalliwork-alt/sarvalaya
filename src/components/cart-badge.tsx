import { Suspense } from "react";
import Link from "next/link";
import { getCartCount } from "@/lib/cart";

export function CartBadge() {
  return (
    <Suspense fallback={<CartLink count={0} />}>
      <CartCount />
    </Suspense>
  );
}

async function CartCount() {
  const count = await getCartCount();
  return <CartLink count={count} />;
}

function CartLink({ count }: { count: number }) {
  const itemLabel = count === 1 ? "item" : "items";
  const countLabel = count > 99 ? "99+" : String(count);

  return (
    <Link
      href="/cart"
      className="relative inline-flex size-11 items-center justify-center text-gold"
      aria-label={`Shopping cart, ${count} ${itemLabel}`}
    >
      <svg viewBox="0 0 24 24" className="size-[22px]" aria-hidden="true">
        <path d="M6 6h15l-1.6 9H7.2L6 6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M6 6 5 3H2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="9" cy="20" r="1.3" fill="currentColor" />
        <circle cx="17" cy="20" r="1.3" fill="currentColor" />
      </svg>
      <span className="brand-fill absolute top-0.5 right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron px-1 text-[11px] leading-none font-semibold text-on-saffron">
        <span aria-hidden="true">{countLabel}</span>
      </span>
    </Link>
  );
}
