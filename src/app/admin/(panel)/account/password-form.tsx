"use client";

import { useActionState, useEffect, useRef } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/password-rules";
import { changePassword, type PasswordState } from "./actions";
import { Field, inputClass, primaryButtonClass } from "../ui";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState | null, FormData>(changePassword, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex max-w-md flex-col gap-5">
      <Field label="Current password" htmlFor="current">
        <input id="current" name="current" type="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      <Field label="New password" htmlFor="next" hint={`At least ${MIN_PASSWORD_LENGTH} characters. A short sentence is easy to remember and hard to guess.`}>
        <input id="next" name="next" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} required className={inputClass} />
      </Field>
      <Field label="New password again" htmlFor="again">
        <input id="again" name="again" type="password" autoComplete="new-password" required className={inputClass} />
      </Field>
      {state ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "border-l-2 border-gold pl-3 text-sm text-cream" : "border-l-2 border-saffron pl-3 text-sm text-cream"}>
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${primaryButtonClass} self-start`}>
        {pending ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
