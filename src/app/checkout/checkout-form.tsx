"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, type CSSProperties, type ReactNode } from "react";
import { placeOrderRequest, type OrderRequestState } from "@/app/cart/actions";
import { LineIcon } from "@/components/line-icon";
import { business } from "@/config/business";
import { store, storeAddressLines } from "@/config/store";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";

type Field = keyof OrderRequestState["errors"];
type Method = "delivery" | "pickup";

export type SummaryLine = {
  readonly id: string;
  readonly name: string;
  readonly quantity: number;
  readonly totalPaise: number;
  readonly image: { readonly url: string } | null;
};

const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  [store.name, ...store.address.lines, store.address.city, store.address.pincode].join(", "),
)}`;

/**
 * The order request: how the customer wants to receive it (delivered, or picked up from the
 * store in Vizag), their details and, for delivery, the address; beside it, the order itself.
 * Nothing is paid here; the family calls to confirm. While the request is being sent, a gold
 * line runs under the button.
 */
export function CheckoutForm({ lines, subtotal }: { lines: readonly SummaryLine[]; subtotal: number }) {
  const [state, action, pending] = useActionState(placeOrderRequest, null as OrderRequestState | null);
  const [method, setMethod] = useState<Method>(state?.values.method === "pickup" ? "pickup" : "delivery");
  const value = (field: Field) => state?.values[field] ?? "";
  const error = (field: Field) => state?.errors[field];
  const pickup = method === "pickup";

  return (
    <div className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] xl:gap-20">
      <form action={action} noValidate className="cart-enter flex max-w-3xl flex-col gap-10" style={{ "--i": 0 } as CSSProperties}>
        <fieldset>
          <legend className="mb-5 font-serif text-2xl font-bold text-cream">How would you like to receive it?</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <MethodOption
              value="delivery"
              checked={!pickup}
              onChange={setMethod}
              icon="delivery"
              title="Deliver to my address"
              text={`Free above ${formatINR(business.freeShippingThresholdPaise)}. Otherwise we confirm the charge on the call.`}
            />
            <MethodOption
              value="pickup"
              checked={pickup}
              onChange={setMethod}
              icon="location"
              title="Pick up at our store"
              text={`Free. Collect it from our store in ${store.address.city}; we call when it is ready.`}
            />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-2xl font-bold text-cream">Your details</legend>
          <Input name="name" label="Full name" autoComplete="name" defaultValue={value("name")} error={error("name")} required />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              name="phone"
              label="Mobile number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={value("phone")}
              error={error("phone")}
              hint="We call this number to confirm your order."
              required
            />
            <Input name="email" label="Email (optional)" type="email" autoComplete="email" defaultValue={value("email")} error={error("email")} />
          </div>
        </fieldset>

        {/* Delivery: the address. Kept in the page (only hidden) when pickup is chosen, so
            anything typed is still there if the customer switches back. */}
        <fieldset className={cn("cart-enter flex flex-col gap-5", pickup && "hidden")} disabled={pickup}>
          <legend className="mb-5 font-serif text-2xl font-bold text-cream">Delivery address</legend>
          <Input name="address" label="House, street and area" autoComplete="street-address" defaultValue={value("address")} error={error("address")} multiline required />
          <div className="grid gap-5 sm:grid-cols-3">
            <Input name="city" label="Town or city" autoComplete="address-level2" defaultValue={value("city")} error={error("city")} required />
            <Input name="state" label="State" autoComplete="address-level1" defaultValue={value("state")} error={error("state")} required />
            <Input name="pincode" label="Pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} defaultValue={value("pincode")} error={error("pincode")} required />
          </div>
        </fieldset>

        {/* Pickup: where the store is and when it is open. */}
        {pickup ? (
          <section aria-labelledby="pickup-title" className="cart-enter border border-line p-6 sm:p-8">
            <h2 id="pickup-title" className="font-serif text-2xl font-bold text-cream">
              Collect from our store
            </h2>
            <address className="mt-4 flex gap-3 text-cream/85 not-italic">
              <LineIcon slug="location" className="mt-0.5 size-5 shrink-0 text-gold" />
              <span>
                <span className="block font-semibold text-cream">{store.name}</span>
                {storeAddressLines().map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </address>
            {store.hours ? (
              <p className="mt-3 flex gap-3 text-cream/85">
                <LineIcon slug="clock" className="mt-0.5 size-5 shrink-0 text-gold" />
                {store.hours}
              </p>
            ) : null}
            <p className="mt-4 text-sm text-cream/70">We call you when your order is packed and ready. Please bring the order number with you.</p>
            <a href={mapsHref} target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-gold underline underline-offset-4">
              Get directions
              <span className="sr-only"> (opens Google Maps)</span>
            </a>
          </section>
        ) : null}

        <Input
          name="note"
          label="Anything we should know? (optional)"
          defaultValue={value("note")}
          error={error("note")}
          hint={pickup ? "A day you would like to collect it, a gift, a size you are unsure of." : "A gift, a festival date, a size you are unsure of."}
          multiline
        />

        <div className="flex flex-col gap-4">
          {state?.message ? (
            <p role="alert" className="border-l-2 border-saffron pl-4 text-cream">
              {state.message}
            </p>
          ) : null}
          <div className="relative w-full sm:w-auto sm:self-start">
            <button
              type="submit"
              disabled={pending}
              className="brand-fill inline-flex min-h-12 w-full items-center justify-center rounded-[2px] border border-saffron bg-saffron px-10 font-semibold tracking-[0.05em] text-on-saffron hover:border-gold hover:bg-gold hover:text-ground disabled:cursor-wait disabled:opacity-80"
            >
              {pending ? "Sending your request…" : "Send order request"}
            </button>
            <span aria-hidden="true" className={cn("absolute inset-x-0 -bottom-2 h-px overflow-hidden", !pending && "invisible")}>
              <span className="sending-line block h-full w-full bg-gold" />
            </span>
          </div>
          <p className="text-sm text-cream/70">
            No payment now. We call you to confirm the price, {pickup ? "when to collect" : "delivery"} and how you would like to pay.
          </p>
        </div>
      </form>

      <Summary lines={lines} subtotal={subtotal} pickup={pickup} />
    </div>
  );
}

function MethodOption({
  value,
  checked,
  onChange,
  icon,
  title,
  text,
}: {
  value: Method;
  checked: boolean;
  onChange: (value: Method) => void;
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-4 border p-5 transition-colors duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold",
        checked ? "border-gold bg-gold/10" : "border-line hover:border-gold/60",
      )}
    >
      <input type="radio" name="method" value={value} checked={checked} onChange={() => onChange(value)} className="sr-only" />
      {/* The radio dot. */}
      <span aria-hidden="true" className={cn("mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border", checked ? "border-gold" : "border-cream/40")}>
        <span className={cn("size-2.5 rounded-full bg-gold transition-transform duration-300", checked ? "scale-100" : "scale-0")} />
      </span>
      <span className="flex flex-col gap-1.5">
        <span className="flex items-center gap-2 font-semibold text-cream">
          <LineIcon slug={icon} className="size-5 text-gold" />
          {title}
        </span>
        <span className="text-sm leading-relaxed text-cream/70">{text}</span>
      </span>
    </label>
  );
}

/** The order, for reference; on phones it comes first so people see what they are ordering. */
function Summary({ lines, subtotal, pickup }: { lines: readonly SummaryLine[]; subtotal: number; pickup: boolean }) {
  const free = pickup || subtotal >= business.freeShippingThresholdPaise;

  return (
    <section
      aria-labelledby="checkout-summary"
      className="cart-enter summary-panel -order-1 rounded-[4px] bg-card p-7 text-ink shadow-[0_20px_50px_-30px_rgb(0_0_0/0.6)] sm:p-9 lg:sticky lg:top-8 lg:order-none"
      style={{ "--i": 1 } as CSSProperties}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="checkout-summary" className="font-serif text-3xl font-bold">
          Your order
        </h2>
        <Link href="/cart" className="text-sm font-semibold text-price underline underline-offset-4">
          Edit cart
        </Link>
      </div>
      <ul className="mt-6 flex flex-col gap-4">
        {lines.map((line) => (
          <li key={line.id} className="flex items-center gap-4">
            <span className="relative block size-16 shrink-0 overflow-hidden rounded-[2px] bg-ground/10">
              {line.image ? <Image src={line.image.url} alt="" fill sizes="64px" className="object-cover" /> : null}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-serif text-lg font-bold">{line.name}</span>
              <span className="block text-sm text-ink/65">Quantity {line.quantity}</span>
            </span>
            <span className="font-serif text-lg tabular-nums">{formatINR(line.totalPaise)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-6 flex flex-col gap-3 border-t border-ink/15 pt-6">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink/75">{pickup ? "Store pickup" : "Delivery"}</dt>
          <dd className={free ? "font-semibold text-price" : undefined}>{free ? "Free" : "Confirmed on call"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-sm font-semibold tracking-[0.12em] uppercase">Total</dt>
          <dd className="font-serif text-4xl font-bold text-price tabular-nums">{formatINR(subtotal)}</dd>
        </div>
      </dl>
    </section>
  );
}

function Input({
  name,
  label,
  error,
  hint,
  multiline = false,
  ...rest
}: {
  name: Field;
  label: string;
  error?: string;
  hint?: ReactNode;
  multiline?: boolean;
  defaultValue: string;
  type?: string;
  inputMode?: "tel" | "numeric" | "email" | "text";
  autoComplete?: string;
  maxLength?: number;
  required?: boolean;
}) {
  const id = `checkout-${name}`;
  const describedBy = [error ? `${id}-error` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  const classes = cn(
    "w-full border bg-card px-4 text-base text-ink outline-offset-2 focus:outline-2 focus:outline-gold",
    multiline ? "min-h-24 py-3" : "min-h-12",
    error ? "border-saffron" : "border-line",
  );

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-cream">
        {label}
      </label>
      {multiline ? (
        <textarea id={id} name={name} rows={3} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={classes} {...rest} />
      ) : (
        <input id={id} name={name} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={classes} {...rest} />
      )}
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
