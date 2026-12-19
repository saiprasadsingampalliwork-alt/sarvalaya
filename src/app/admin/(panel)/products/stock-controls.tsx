"use client";

import { useActionState} from "react";
import { setProductActive, setStock, type ProductActionState } from "./actions";
import { inputClass } from "../ui";
import { cn } from "@/lib/cn";
import { useBusy } from "@/lib/use-busy";

/** Type the count and save, right in the list. */
export function StockEditor({ id, stock, name, size }: { id: string; stock: number; name: string; size?: string }) {
  const [state, action, pending] = useActionState<ProductActionState | null, FormData>(setStock, null);

  return (
    // Phones: "Stock" (or the size), a count box filling the row, then Save; the saved note goes
    // underneath. Wider screens: a compact row beside the product.
    <form action={action} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-2 md:flex">
      <input type="hidden" name="id" value={id} />
      <span className={cn("truncate text-xs text-cream/70 md:w-20 md:text-right", !size && "md:hidden")} aria-hidden="true" title={size}>
        {size ?? "Stock"}
      </span>
      <label htmlFor={`stock-${id}`} className="sr-only">
        Stock of {name}
      </label>
      <input
        key={stock}
        id={`stock-${id}`}
        name="stock"
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        defaultValue={stock}
        className={cn(inputClass, "px-2 text-center md:w-20!", stock === 0 && "border-saffron")}
      />
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className="inline-flex min-h-11 items-center justify-center rounded-[2px] border border-gold px-4 text-sm text-gold hover:bg-gold hover:text-ground disabled:opacity-60">
        {pending ? "Saving" : "Save"}
      </button>
      <span role="status" className={cn("col-span-3 -mt-1 text-right text-xs empty:-mt-2 md:mt-0 md:w-12 md:text-left md:empty:mt-0", state?.ok ? "text-cream/70" : "text-saffron")}>
        {pending ? "" : state?.message}
      </span>
    </form>
  );
}

/** Shows or hides the product in the shop. */
export function ActiveSwitch({ id, isActive, name }: { id: string; isActive: boolean; name: string }) {
  const { pending, run } = useBusy();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isActive}
      aria-label={`Show ${name} in the shop`}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() => run("active", () => setProductActive(id, !isActive))}
      className="flex min-h-11 items-center gap-2 text-sm text-cream/85 disabled:opacity-60"
    >
      <span className={cn("relative h-6 w-10 rounded-full border transition-colors", isActive ? "border-gold bg-gold" : "border-line bg-band")}>
        <span className={cn("absolute top-0.5 size-4.5 rounded-full transition-all", isActive ? "left-[1.1rem] bg-ground" : "left-0.5 bg-cream/60")} />
      </span>
      {isActive ? "Shown" : "Hidden"}
    </button>
  );
}
