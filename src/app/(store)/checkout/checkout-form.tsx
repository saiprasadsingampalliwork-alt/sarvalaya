"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import { applyCoupon, placeOrderRequest, type CouponResult, type OrderRequestState } from "@/app/(store)/cart/actions";
import { EmailSuggestion, MobileInput } from "@/components/forms/contact-inputs";
import { LineIcon } from "@/components/line-icon";
import { store } from "@/config/store";
import { WhatsappOffersBox } from "@/components/forms/whatsapp-offers";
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

/** Store details and delivery rules from the staff panel's Store settings. */
export type CheckoutShop = { freeShippingPaise: number; city: string; hours: string | null; addressLines: string[]; mapsQuery: string };

/**
 * The order request: how the customer wants to receive it (delivered, or picked up from the
 * store in Vizag), their details and, for delivery, the address; beside it, the order itself.
 * Nothing is paid here; the family calls to confirm. While the request is being sent, a gold
 * line runs under the button.
 */
export type CheckoutCustomer = { name: string; phone: string; email: string };

export function CheckoutForm({ lines, subtotal, shop, customer }: { lines: readonly SummaryLine[]; subtotal: number; shop: CheckoutShop; customer: CheckoutCustomer | null }) {
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.mapsQuery)}`;
  const [state, action, pending] = useActionState(placeOrderRequest, null as OrderRequestState | null);
  const [method, setMethod] = useState<Method>(state?.values.method === "pickup" ? "pickup" : "delivery");
  // A signed-in customer's details start filled in.
  const value = (field: Field) => state?.values[field] ?? (customer && (field === "name" || field === "phone" || field === "email") ? customer[field] : "");
  const error = (field: Field) => state?.errors[field];
  const pickup = method === "pickup";
  const [coupon, setCoupon] = useState<CouponResult | null>(null);

  return (
    <div className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] xl:gap-20">
      <form action={action} noValidate className="cart-enter flex max-w-3xl flex-col gap-10" style={{ "--i": 0 } as CSSProperties}>
        <input type="hidden" name="coupon" value={coupon?.ok ? (coupon.code ?? "") : ""} />
        <p className="text-sm text-cream/75">
          {customer ? (
            <>
              Signed in as <span className="text-cream">{customer.email}</span>. This order will be saved to{" "}
              <Link href="/account" className="text-gold underline underline-offset-4 hover:text-cream">
                your account
              </Link>
              .
            </>
          ) : (
            <>
              Have an account?{" "}
              <Link href="/account/sign-in?next=%2Fcheckout" className="text-gold underline underline-offset-4 hover:text-cream">
                Sign in
              </Link>{" "}
              to fill in your details and keep track of this order. Or just carry on below.
            </>
          )}
        </p>
        <fieldset>
          <legend className="mb-5 font-serif text-2xl font-bold text-cream">How would you like to receive it?</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <MethodOption
              value="delivery"
              checked={!pickup}
              onChange={setMethod}
              icon="delivery"
              title="Deliver to my address"
              text={shop.freeShippingPaise === 0 ? "Free delivery." : `Free above ${formatINR(shop.freeShippingPaise)}. Otherwise we confirm the charge on the call.`}
            />
            <MethodOption
              value="pickup"
              checked={pickup}
              onChange={setMethod}
              icon="location"
              title="Pick up at our store"
              text={`Free. Collect it from our store in ${shop.city}; we call when it is ready.`}
            />
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-5 font-serif text-2xl font-bold text-cream">Your details</legend>
          <Input name="name" label="Full name" autoComplete="name" defaultValue={value("name")} error={error("name")} required />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input name="phone" label="Mobile number" defaultValue={value("phone")} error={error("phone")} hint="10 digits. We call this number to confirm your order and send updates on WhatsApp." required />
            <Input name="email" label="Email (optional)" type="email" autoComplete="email" defaultValue={value("email")} error={error("email")} />
          </div>
          <WhatsappOffersBox id="checkout-whatsapp-offers" defaultChecked={state?.values.whatsappOffers === "on"} />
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
                {shop.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </span>
            </address>
            {shop.hours ? (
              <p className="mt-3 flex gap-3 text-cream/85">
                <LineIcon slug="clock" className="mt-0.5 size-5 shrink-0 text-gold" />
                {shop.hours}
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
              aria-busy={pending || undefined}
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
          <p className="text-sm text-cream/70">
            By sending this request you agree to our{" "}
            <Link href="/terms" target="_blank" className="text-gold underline underline-offset-4">
              terms
            </Link>
            ,{" "}
            <Link href="/returns" target="_blank" className="text-gold underline underline-offset-4">
              returns policy
            </Link>{" "}
            and{" "}
            <Link href="/privacy" target="_blank" className="text-gold underline underline-offset-4">
              privacy policy
            </Link>
            .<span className="sr-only"> These links open in a new tab, so your order details stay here.</span>
          </p>
        </div>
      </form>

      <Summary lines={lines} subtotal={subtotal} pickup={pickup} freeShippingPaise={shop.freeShippingPaise} coupon={coupon} onCoupon={setCoupon} />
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
function Summary({
  lines,
  subtotal,
  pickup,
  freeShippingPaise,
  coupon,
  onCoupon,
}: {
  lines: readonly SummaryLine[];
  subtotal: number;
  pickup: boolean;
  freeShippingPaise: number;
  coupon: CouponResult | null;
  onCoupon: (result: CouponResult | null) => void;
}) {
  const free = pickup || subtotal >= freeShippingPaise;
  const discount = coupon?.ok ? (coupon.discountPaise ?? 0) : 0;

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
      <CouponBox coupon={coupon} onCoupon={onCoupon} />
      <dl className="mt-6 flex flex-col gap-3 border-t border-ink/15 pt-6">
        {discount > 0 ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink/75">Discount ({coupon?.code})</dt>
            <dd className="font-semibold text-price tabular-nums">−{formatINR(discount)}</dd>
          </div>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink/75">{pickup ? "Store pickup" : "Delivery"}</dt>
          <dd className={free ? "font-semibold text-price" : undefined}>{free ? "Free" : "Confirmed on call"}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-sm font-semibold tracking-[0.12em] uppercase">Total</dt>
          <dd className="font-serif text-4xl font-bold text-price tabular-nums">{formatINR(subtotal - discount)}</dd>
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
    "field w-full px-4 text-base",
    multiline ? "min-h-24 py-3" : "min-h-12",
  );

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-cream">
        {label}
      </label>
      {name === "phone" ? (
        <MobileInput id={id} name={name} defaultValue={rest.defaultValue} invalid={Boolean(error)} describedBy={describedBy} />
      ) : multiline ? (
        <textarea id={id} name={name} rows={3} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={classes} {...rest} />
      ) : (
        <input id={id} name={name} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={classes} {...rest} />
      )}
      {name === "email" ? <EmailSuggestion inputId={id} /> : null}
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

/** An optional discount code, checked against the cart before the order is placed. */
function CouponBox({ coupon, onCoupon }: { coupon: CouponResult | null; onCoupon: (result: CouponResult | null) => void }) {
  const [code, setCode] = useState("");
  const [pending, startTransition] = useTransition();
  const applied = coupon?.ok;

  if (applied) {
    return (
      <p className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-5 text-sm" role="status">
        <span className="font-semibold text-price">{coupon.message}</span>
        <button type="button" onClick={() => onCoupon(null)} className="min-h-11 font-semibold underline underline-offset-4">
          Remove
        </button>
      </p>
    );
  }

  return (
    <form
      className="mt-6 border-t border-ink/15 pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => onCoupon(await applyCoupon(code)));
      }}
    >
      <label htmlFor="coupon-code" className="text-sm font-semibold">
        Discount code
      </label>
      <span className="mt-2 flex gap-2">
        <input
          id="coupon-code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          autoComplete="off"
          aria-invalid={coupon && !coupon.ok ? true : undefined}
          aria-describedby={coupon && !coupon.ok ? "coupon-error" : undefined}
          className="min-h-11 w-full min-w-0 rounded-[2px] border border-ink/25 bg-transparent px-3 tracking-wider uppercase focus:border-price focus:outline-none"
        />
        <button type="submit" disabled={pending || !code.trim()} aria-busy={pending || undefined} className="min-h-11 shrink-0 rounded-[2px] border border-ink px-4 text-sm font-semibold hover:bg-ink hover:text-card disabled:opacity-50">
          {pending ? "Checking…" : "Apply"}
        </button>
      </span>
      {coupon && !coupon.ok ? (
        <span id="coupon-error" role="alert" className="mt-2 block text-sm text-[#a3261b]">
          {coupon.message}
        </span>
      ) : null}
    </form>
  );
}
