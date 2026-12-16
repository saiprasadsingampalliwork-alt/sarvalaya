"use client";

import { useActionState, useState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmailSuggestion, MobileInput } from "@/components/forms/contact-inputs";
import { WhatsappOffersBox } from "@/components/forms/whatsapp-offers";
import { CUSTOMER_MIN_PASSWORD } from "@/lib/account/rules";
import { cn } from "@/lib/cn";
import { registerCustomer, signInCustomer, type AccountFormState } from "./actions";

type FieldProps = {
  name: "name" | "email" | "phone" | "password";
  label: string;
  error?: string;
  hint?: ReactNode;
  defaultValue?: string;
  type?: string;
  inputMode?: "tel" | "email" | "text";
  autoComplete: string;
  /** Offer a fix for a likely typo in the email's provider. */
  suggest?: boolean;
};

function Field({ name, label, error, hint, type = "text", suggest, ...rest }: FieldProps) {
  const id = `account-${name}`;
  const [shown, setShown] = useState(false);
  const password = type === "password";
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-cream">
        {label}
      </label>
      {name === "phone" ? (
        <MobileInput id={id} name={name} defaultValue={rest.defaultValue} invalid={Boolean(error)} describedBy={describedBy} />
      ) : (
      <span className="relative flex">
        <input
          id={id}
          name={name}
          type={password && shown ? "text" : type}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn("field min-h-12 w-full px-4 text-base", password && "pr-20")}
          {...rest}
        />
        {password ? (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-pressed={shown}
            aria-controls={id}
            className="absolute inset-y-0 right-0 px-4 text-sm text-cream/70 underline underline-offset-4 hover:text-cream"
          >
            {shown ? "Hide" : "Show"}
          </button>
        ) : null}
      </span>
      )}
      {name === "email" && suggest ? <EmailSuggestion inputId={id} /> : null}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-cream/60">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-semibold text-saffron">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Message({ state }: { state: AccountFormState | null }) {
  if (!state?.message) return null;
  return (
    <p role="alert" className="border-l-2 border-saffron pl-3 text-sm font-semibold text-saffron">
      {state.message}
    </p>
  );
}

const withNext = (path: string, next: string) => (next && next !== "/account" ? `${path}?next=${encodeURIComponent(next)}` : path);

export function SignInForm({ next, phone }: { next: string; phone: string | null }) {
  const [state, action, pending] = useActionState(signInCustomer, null as AccountFormState | null);
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Message state={state} />
      <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" defaultValue={state?.values.email} />
      <Field name="password" label="Password" type="password" autoComplete="current-password" />
      <Button type="submit" busy={pending} className="self-start">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-sm text-cream/75">
        New here?{" "}
        <Link href={withNext("/account/register", next)} className="text-gold underline underline-offset-4 hover:text-cream">
          Create an account
        </Link>
      </p>
      <p className="text-sm text-cream/60">Forgot your password? Please call us{phone ? ` on ${phone}` : ""} and we’ll help you back in.</p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(registerCustomer, null as AccountFormState | null);
  const error = (field: keyof AccountFormState["errors"]) => state?.errors[field];
  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Message state={state} />
      <Field name="name" label="Full name" autoComplete="name" defaultValue={state?.values.name} error={error("name")} />
      <Field name="email" label="Email" type="email" inputMode="email" autoComplete="email" defaultValue={state?.values.email} error={error("email")} hint="You sign in with this." suggest />
      <Field name="phone" label="Mobile number" autoComplete="tel-national" defaultValue={state?.values.phone} error={error("phone")} hint="10 digits. We call this number to confirm your orders and send updates on WhatsApp." />
      <WhatsappOffersBox id="register-whatsapp-offers" defaultChecked={state?.values.whatsappOffers === "on"} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" error={error("password")} hint={`At least ${CUSTOMER_MIN_PASSWORD} characters.`} />
      <Button type="submit" busy={pending} className="self-start">
        {pending ? "Creating your account…" : "Create account"}
      </Button>
      <p className="text-sm text-cream/75">
        Already have an account?{" "}
        <Link href={withNext("/account/sign-in", next)} className="text-gold underline underline-offset-4 hover:text-cream">
          Sign in
        </Link>
      </p>
    </form>
  );
}
