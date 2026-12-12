"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type SignInState } from "../auth-actions";
import { Field, inputClass } from "../(panel)/ui";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState | null, FormData>(signIn, null);
  const next = useSearchParams().get("next") ?? "";

  return (
    <form action={action} className="mt-8 flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state?.email} className={inputClass} />
      </Field>
      <Field label="Password" htmlFor="password">
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      {state?.message ? (
        <p role="alert" className="border-l-2 border-saffron pl-3 text-sm text-cream">
          {state.message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="brand-fill inline-flex min-h-11 items-center justify-center rounded-[2px] border border-saffron bg-saffron font-semibold tracking-[0.05em] text-on-saffron hover:border-gold hover:bg-gold hover:text-ground disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-xs text-cream/60">Forgotten your password? Ask the owner to set a new one.</p>
    </form>
  );
}
