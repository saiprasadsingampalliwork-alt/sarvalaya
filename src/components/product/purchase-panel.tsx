"use client";

import { useActionState, useState } from "react";
import { submitPurchase, type PurchaseState } from "@/app/(store)/product/actions";
import { Button } from "@/components/ui/button";
import { useSize } from "@/components/product/size-context";

/** Quantity and the buy buttons, for the size picked above (see size-context). */
export function PurchasePanel({ slug }: { slug: string }) {
  const { selected, sizes } = useSize();
  const stock = selected.stock;
  const soldOut = stock <= 0;
  const [quantity, setQuantity] = useState(1);
  // A new size may have fewer pieces than the quantity chosen for the last one.
  const [forSize, setForSize] = useState(selected.id);
  if (forSize !== selected.id) {
    setForSize(selected.id);
    setQuantity(1);
  }
  const [state, formAction, pending] = useActionState(submitPurchase, null as PurchaseState | null);
  // Which button was pressed, so only that one shows it's working.
  const [intent, setIntent] = useState<"add" | "buy">("add");
  const max = Math.max(stock, 1);

  function changeQuantity(next: number) {
    setQuantity(Math.min(max, Math.max(1, next)));
  }

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="variant" value={selected.id} />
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
        <Button type="submit" name="intent" value="add" onClick={() => setIntent("add")} disabled={soldOut || pending} busy={pending && intent === "add"}>
          {soldOut && sizes.length > 1 ? `${selected.label} is sold out` : pending && intent === "add" ? "Adding…" : "Add to Cart"}
        </Button>
        <Button type="submit" name="intent" value="buy" variant="outline" onClick={() => setIntent("buy")} disabled={soldOut || pending} busy={pending && intent === "buy"}>
          {pending && intent === "buy" ? "One moment…" : "Buy Now"}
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
