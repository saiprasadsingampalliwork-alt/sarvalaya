"use client";

import { useActionState, useState } from "react";
import { submitPurchase, type PurchaseState } from "@/app/product/actions";
import { Button } from "@/components/ui/button";

export function PurchasePanel({ slug, stock }: { slug: string; stock: number }) {
  const soldOut = stock <= 0;
  const [quantity, setQuantity] = useState(1);
  const [state, formAction, pending] = useActionState(submitPurchase, null as PurchaseState | null);
  const max = Math.max(stock, 1);

  function changeQuantity(next: number) {
    setQuantity(Math.min(max, Math.max(1, next)));
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="quantity" value={soldOut ? 1 : quantity} />
      <div className="flex items-center gap-3">
        <span id={`${slug}-qty`} className="text-sm text-cream">
          Quantity
        </span>
        <div className="inline-flex items-center border border-line" role="group" aria-labelledby={`${slug}-qty`}>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-gold disabled:opacity-60"
            aria-label="Decrease quantity"
            disabled={soldOut || quantity <= 1}
            onClick={() => changeQuantity(quantity - 1)}
          >
            −
          </button>
          <span className="inline-flex min-w-11 items-center justify-center text-cream" aria-live="polite">
            {soldOut ? 0 : quantity}
          </span>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-gold disabled:opacity-60"
            aria-label="Increase quantity"
            disabled={soldOut || quantity >= stock}
            onClick={() => changeQuantity(quantity + 1)}
          >
            +
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="add" disabled={soldOut || pending}>
          Add to Cart
        </Button>
        <Button type="submit" name="intent" value="buy" variant="outline" disabled={soldOut || pending}>
          Buy Now
        </Button>
      </div>
      {state ? (
        <p role={state.ok ? "status" : "alert"} className="text-cream">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
