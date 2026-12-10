"use client";

import { useActionState, useEffect } from "react";
import { submitPurchase, type PurchaseState } from "@/app/product/actions";
import { useToast } from "@/components/ui/toast";

export function AddToCartButton({ slug, name, stock }: { slug: string; name: string; stock: number }) {
  const [state, action, pending] = useActionState(submitPurchase, null as PurchaseState | null);
  const added = state?.ok === true;
  const { showToast } = useToast();

  // Say so on screen too ("Lord Ganesha added to cart." or why it could not be added).
  useEffect(() => {
    if (state?.message) showToast(state.message);
  }, [state, showToast]);

  return (
    <form action={action}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="quantity" value="1" />
      <input type="hidden" name="intent" value="add" />
      <button
        type="submit"
        disabled={stock <= 0 || pending}
        aria-label={stock <= 0 ? `${name} is sold out` : added ? `${name} added to cart` : `Add ${name} to cart`}
        className="brand-fill inline-flex size-11 items-center justify-center rounded-full bg-saffron text-on-saffron disabled:cursor-not-allowed disabled:opacity-60"
      >
        {added ? <CheckIcon /> : <CartIcon />}
      </button>
      <span className="sr-only" role="status">
        {state?.message ?? ""}
      </span>
    </form>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[22px]" aria-hidden="true">
      <path d="M6 6h15l-1.6 9H7.2L6 6z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M6 6 5 3H2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="9" cy="20" r="1.3" fill="currentColor" />
      <circle cx="17" cy="20" r="1.3" fill="currentColor" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[22px]" aria-hidden="true">
      <path d="M5 12.5 9.2 17 19 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
