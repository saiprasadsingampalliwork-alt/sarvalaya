"use client";

import { useActionState, useState, type ReactNode } from "react";
import { EmailSuggestion, MobileInput } from "@/components/forms/contact-inputs";
import { Button } from "@/components/ui/button";
import { contactPage, contactTopics } from "@/content/contact";
import { cn } from "@/lib/cn";
import { sendContactMessage, type ContactFields, type ContactState } from "./actions";

export type ContactPrefill = Partial<Pick<ContactFields, "name" | "phone" | "email">>;

/** The Contact page's message form. A signed-in customer finds their details filled in. */
export function ContactForm({ prefill = {} }: { prefill?: ContactPrefill }) {
  const [state, action, pending] = useActionState(sendContactMessage, null as ContactState | null);
  const values = state && !state.ok ? state.values : null;
  const errors = state && !state.ok ? state.errors : {};
  const [topic, setTopic] = useState(values?.topic ?? "");

  if (state?.ok) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 border border-gold/50 bg-band px-6 py-8">
        <span aria-hidden="true" className="inline-flex size-12 items-center justify-center rounded-full border border-gold text-gold">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
        <p className="font-serif text-2xl font-bold text-cream">Message sent</p>
        <p className="text-base leading-relaxed text-cream/85">{state.message}</p>
      </div>
    );
  }

  const describe = (name: keyof ContactFields, hint?: boolean) => [errors[name] ? `contact-${name}-error` : null, hint ? `contact-${name}-hint` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form action={action} noValidate className="flex flex-col gap-5 border border-line bg-band px-5 py-6 sm:px-7 sm:py-8" aria-labelledby="contact-form-title">
      <div>
        <h2 id="contact-form-title" className="font-serif text-3xl font-bold text-cream">
          {contactPage.form.title}
        </h2>
        <p className="mt-2 text-base leading-relaxed text-cream/80">{contactPage.form.text}</p>
      </div>

      {/* Hidden from people; only bots fill it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="name" label="Your name" error={errors.name}>
          <input
            id="contact-name"
            name="name"
            autoComplete="name"
            maxLength={120}
            required
            defaultValue={values?.name ?? prefill.name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={describe("name")}
            className="field min-h-12 w-full px-4 text-base"
          />
        </Field>
        <Field name="phone" label="Mobile number" error={errors.phone}>
          <MobileInput id="contact-phone" name="phone" defaultValue={values?.phone ?? prefill.phone} invalid={Boolean(errors.phone)} describedBy={describe("phone")} />
        </Field>
      </div>

      <Field name="email" label="Email (optional)" error={errors.email}>
        <input
          id="contact-email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={200}
          defaultValue={values?.email ?? prefill.email}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describe("email")}
          className="field min-h-12 w-full px-4 text-base"
        />
        <EmailSuggestion inputId="contact-email" />
      </Field>

      <div className={cn("grid gap-5", topic === "order" && "sm:grid-cols-2")}>
        <Field name="topic" label="What is it about?" error={errors.topic}>
          <select
            id="contact-topic"
            name="topic"
            required
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            aria-invalid={errors.topic ? true : undefined}
            aria-describedby={describe("topic")}
            className={cn("field min-h-12 w-full px-4 text-base", !topic && "text-cream/60")}
          >
            <option value="" disabled>
              Choose one
            </option>
            {contactTopics.map((option) => (
              <option key={option.value} value={option.value} className="text-ink">
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        {topic === "order" ? (
          <Field name="orderNumber" label="Order number (optional)" error={errors.orderNumber} hint="It starts with SV-, on your thank-you page and emails.">
            <input
              id="contact-orderNumber"
              name="orderNumber"
              autoComplete="off"
              maxLength={40}
              placeholder="SV-"
              defaultValue={values?.orderNumber}
              aria-invalid={errors.orderNumber ? true : undefined}
              aria-describedby={describe("orderNumber", true)}
              className="field min-h-12 w-full px-4 text-base uppercase placeholder:normal-case"
            />
          </Field>
        ) : null}
      </div>

      <Field name="message" label="Your message" error={errors.message}>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          maxLength={2000}
          defaultValue={values?.message}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describe("message")}
          className="field min-h-32 w-full px-4 py-3 text-base"
        />
      </Field>

      {state && !state.ok && Object.keys(errors).length === 0 ? (
        <p role="alert" className="text-sm font-semibold text-saffron">
          {state.message}
        </p>
      ) : null}

      <Button type="submit" busy={pending} className="self-start">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}

function Field({ name, label, error, hint, children }: { name: keyof ContactFields; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`contact-${name}`} className="text-sm font-semibold text-cream">
        {label}
      </label>
      {children}
      {hint ? (
        <p id={`contact-${name}-hint`} className="text-sm text-cream/60">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`contact-${name}-error`} role="alert" className="text-sm font-semibold text-saffron">
          {error}
        </p>
      ) : null}
    </div>
  );
}
