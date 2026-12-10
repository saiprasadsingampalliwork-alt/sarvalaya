"use client";

import { useActionState, useId } from "react";
import { requestStockAlert, type StockAlertState } from "@/app/product/actions";

/** Shown on a sold-out piece: leave a phone number and the family calls when it is back. */
export function BackInStock({ slug, name }: { slug: string; name: string }) {
  const [state, action, pending] = useActionState(requestStockAlert, null as StockAlertState | null);
  const id = useId();

  if (state?.ok) {
    return (
      <p role="status" className="mt-6 border border-gold/50 bg-band px-5 py-4 text-cream">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="mt-6 border border-line bg-band px-5 py-5" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="font-serif text-2xl font-bold text-cream">
        Tell me when it’s back
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-cream/80">Leave your number and we will call you as soon as {name} is in stock again.</p>
      <input type="hidden" name="slug" value={slug} />
      {/* Hidden from people; only bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 flex-col gap-2 text-sm font-semibold text-cream">
          Name (optional)
          <input name="name" autoComplete="name" maxLength={120} className="min-h-12 w-full border border-line bg-card px-4 text-base text-ink outline-offset-2 focus:outline-2 focus:outline-gold" />
        </label>
        <label className="flex flex-1 flex-col gap-2 text-sm font-semibold text-cream">
          Mobile number
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            defaultValue={state?.phone}
            aria-invalid={state && !state.ok ? true : undefined}
            aria-describedby={state && !state.ok ? `${id}-error` : undefined}
            className="min-h-12 w-full border border-line bg-card px-4 text-base text-ink outline-offset-2 focus:outline-2 focus:outline-gold aria-invalid:border-saffron"
          />
        </label>
      </div>
      {state && !state.ok ? (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm font-semibold text-saffron">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="brand-fill mt-4 inline-flex min-h-11 items-center justify-center rounded-[2px] border border-saffron bg-saffron px-6 font-semibold tracking-[0.04em] text-on-saffron hover:border-gold hover:bg-gold hover:text-ground disabled:opacity-60"
      >
        {pending ? "Saving…" : "Notify me"}
      </button>
    </form>
  );
}
