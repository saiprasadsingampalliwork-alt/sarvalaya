import { Suspense, type CSSProperties } from "react";
import Image from "next/image";
import { Sketch } from "@/app/(store)/about/sketches";
import { LogoLoader } from "@/components/logo-loader";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { LineIcon } from "@/components/line-icon";
import { store as brand } from "@/config/store";
import { addressLines, getSettings } from "@/lib/settings";
import { withSize } from "@/lib/variants";
import { getOwnOrder } from "@/lib/cart";
import { customerStatus } from "@/lib/account/orders";
import { formatINR } from "@/lib/format-inr";

export const metadata = {
  title: "Thank you",
  robots: { index: false },
};

type OrderPageProps = { params: Promise<{ number: string }> };

export default function OrderPage({ params }: OrderPageProps) {
  return (
    <Container className="py-12 sm:py-20">
      <Suspense fallback={<LogoLoader label="Loading your order" />}>
        <OrderContents params={params} />
      </Suspense>
    </Container>
  );
}

type Snapshot = { name?: string; phone?: string; method?: "delivery" | "pickup"; deliveryFree?: boolean };

/**
 * The thank-you page after an order request. It only shows the order in the browser that placed
 * it (a cookie set when the order is saved); anyone else just sees a short note.
 */
async function OrderContents({ params }: OrderPageProps) {
  const { number } = await params;
  const [order, { store }] = await Promise.all([getOwnOrder(number), getSettings()]);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl text-center">
        <h1 className="font-serif text-4xl font-bold text-cream">Order {number}</h1>
        <p className="mt-4 text-cream/80">
          For details of this order, please call us{store.phone ? ` on ${store.phone}` : ""} and mention the order number.
        </p>
        <div className="mt-8">
          <Button href="/shop">Continue to the shop</Button>
        </div>
      </div>
    );
  }

  const details = (order.addressSnapshot ?? {}) as Snapshot;
  const firstName = details.name?.split(/\s+/)[0];
  const phoneEnd = details.phone?.slice(-4);
  const pickup = details.method === "pickup";
  // Opened later from the account page, once the family has taken it further.
  const waiting = order.status === "COD_PENDING" || order.status === "PAID" || order.status === "PENDING_PAYMENT";

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
      <Sketch name="lamps" label="A line drawing of lit brass diyas" className="w-full max-w-[20rem] text-gold" />
      <p className="cart-enter mt-4 text-sm font-semibold tracking-[0.2em] text-gold uppercase" style={{ "--i": 1 } as CSSProperties}>
        {waiting ? "Order request received" : customerStatus(order.status, pickup ? "pickup" : "delivery")}
      </p>
      <h1 className="cart-enter mt-3 font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl" style={{ "--i": 2 } as CSSProperties}>
        {waiting ? `Thank you${firstName ? `, ${firstName}` : ""}` : `Order ${order.number}`}
      </h1>
      {waiting ? (
        <p className="cart-enter mt-5 max-w-xl text-lg leading-relaxed text-cream/80" style={{ "--i": 3 } as CSSProperties}>
          Your request <span className="font-semibold whitespace-nowrap text-gold">{order.number}</span> is with us. We will call you
          {phoneEnd ? ` on the number ending ${phoneEnd}` : ""}
          {pickup ? " to confirm the price and payment, and again when it is ready to collect." : " to confirm the price, delivery and payment before anything is packed."}
        </p>
      ) : (
        <p className="cart-enter mt-5 max-w-xl text-lg leading-relaxed text-cream/80" style={{ "--i": 3 } as CSSProperties}>
          Placed on {new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(order.createdAt)}. For any question about it, please call us
          {store.phone ? ` on ${store.phone}` : ""}.
        </p>
      )}

      <section aria-label="What you asked for" className="cart-enter summary-panel mt-12 w-full rounded-[4px] bg-card p-7 text-left text-ink sm:p-9" style={{ "--i": 4 } as CSSProperties}>
        <ul className="flex flex-col gap-4">
          {order.items.map((item) => {
            const image = item.product.images[0];
            return (
              <li key={item.id} className="flex items-center gap-4">
                <span className="relative block size-16 shrink-0 overflow-hidden rounded-[2px] bg-ground/10">
                  {image ? <Image src={image.url} alt="" fill sizes="64px" className="object-cover" /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-lg font-bold">{withSize(item.nameSnapshot, item.sizeSnapshot)}</span>
                  <span className="block text-sm text-ink/65">Quantity {item.quantity}</span>
                </span>
                <span className="font-serif text-lg tabular-nums">{formatINR(item.unitPricePaise * item.quantity)}</span>
              </li>
            );
          })}
        </ul>
        <dl className="mt-6 flex flex-col gap-3 border-t border-ink/15 pt-6">
          {order.discountPaise > 0 ? (
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink/75">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
              <dd className="font-semibold text-price tabular-nums">−{formatINR(order.discountPaise)}</dd>
            </div>
          ) : null}
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-ink/75">{pickup ? "Store pickup" : "Delivery"}</dt>
            <dd className={details.deliveryFree ? "font-semibold text-price" : undefined}>{details.deliveryFree ? "Free" : "Confirmed on call"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-sm font-semibold tracking-[0.12em] uppercase">Total</dt>
            <dd className="font-serif text-3xl font-bold text-price tabular-nums">{formatINR(order.totalPaise)}</dd>
          </div>
        </dl>
      </section>

      {pickup ? (
        <section aria-labelledby="pickup-title" className="cart-enter mt-6 w-full border border-line p-7 text-left sm:p-9" style={{ "--i": 5 } as CSSProperties}>
          <h2 id="pickup-title" className="font-serif text-2xl font-bold text-cream">
            Where to collect it
          </h2>
          <address className="mt-4 flex gap-3 text-cream/85 not-italic">
            <LineIcon slug="location" className="mt-0.5 size-5 shrink-0 text-gold" />
            <span>
              <span className="block font-semibold text-cream">{brand.name}</span>
              {addressLines(store).map((line) => (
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
          <p className="mt-4 text-sm text-cream/70">Please bring your order number, {order.number}.</p>
        </section>
      ) : null}

      <div className="cart-enter mt-10 flex flex-wrap justify-center gap-3" style={{ "--i": 6 } as CSSProperties}>
        <Button href="/shop">Continue shopping</Button>
        <Button href="/contact" variant="outline">
          Contact us
        </Button>
      </div>
    </div>
  );
}
