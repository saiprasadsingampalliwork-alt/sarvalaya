"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type NewsletterState } from "@/app/(store)/newsletter/actions";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, null as NewsletterState | null);

  return (
    <form action={action} className="mt-7 flex flex-wrap items-center justify-center gap-3">
      <label className="sr-only" htmlFor="email">
        Email address
      </label>
      <input
        id="email"
        name="email"
        type="email"
        placeholder="Your email address"
        autoComplete="email"
        required
        aria-invalid={state?.ok === false}
        className="field min-h-12 w-full max-w-sm flex-1 px-4 text-base"
      />
      <Button type="submit" busy={pending}>
        {pending ? "Subscribing…" : "Subscribe"}
      </Button>
      <p className="w-full text-[15px] text-cream" role="status" aria-live="polite">
        {state?.message ?? ""}
      </p>
    </form>
  );
}
