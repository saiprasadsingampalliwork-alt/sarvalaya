import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { readSettings } from "@/lib/settings";
import { withSize } from "@/lib/variants";
import { formatDateTime, nextSteps, readContact, statusLabel, telHref, whatsappHref } from "@/lib/admin/orders";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { MethodTag, outlineButtonClass, Panel, SectionLink, StatusBadge } from "../../ui";
import { NoteForm, StepForms } from "./order-forms";

type Params = Promise<{ number: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return { title: `Order ${(await params).number}` };
}

export default function OrderPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/orders" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← All orders
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the order" />}>
        <OrderDetail params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetail({ params }: { params: Params }) {
  const staff = await requireSection("orders");
  const { number } = await params;
  const order = await prisma.order.findUnique({
    where: { number },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: {
          product: { select: { id: true, slug: true, stock: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } } } },
          variant: { select: { stock: true } },
        },
      },
      events: { orderBy: { createdAt: "asc" }, include: { staff: { select: { name: true } } } },
    },
  });
  if (!order) notFound();
  const { store, business } = await readSettings();

  const contact = readContact(order.addressSnapshot);
  const steps = nextSteps(order.status, contact.method);
  const firstName = contact.name.split(" ")[0];
  const whatsappText =
    order.status === "PACKED" && contact.method === "pickup"
      ? `Namaste ${firstName}, your Sarvalaya order ${order.number} is ready to collect at our store. ${store.hours ?? ""}`.trim()
      : order.status === "SHIPPED"
        ? `Namaste ${firstName}, your Sarvalaya order ${order.number} has been sent${order.courier ? ` by ${order.courier}` : ""}${order.trackingNumber ? `, tracking number ${order.trackingNumber}` : ""}.`
        : `Namaste ${firstName}, this is Sarvalaya about your order ${order.number}.`;
  const addressLines = [contact.address, [contact.city, contact.state].filter(Boolean).join(", "), contact.pincode].filter(Boolean) as string[];
  const shortOfStock = !order.stockDeductedAt && ["COD_PENDING", "PAID"].includes(order.status) ? order.items.filter((item) => (item.variant?.stock ?? item.product.stock) < item.quantity) : [];

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] text-gold uppercase">Order</p>
          <h1 className="font-serif text-3xl font-bold text-cream sm:text-4xl">{order.number}</h1>
          <p className="mt-1 text-sm text-cream/70">Placed {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-col sm:items-end">
          <StatusBadge status={order.status} method={contact.method} className="px-3 py-1 text-sm" />
          <MethodTag method={contact.method} />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <Panel title="Customer">
            <p className="text-lg font-semibold text-cream">{contact.name}</p>
            <p className="mt-0.5 text-cream/85">
              {contact.phone}
              {contact.email ? <span className="text-cream/65"> · {contact.email}</span> : null}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={telHref(contact.phone)} className={outlineButtonClass}>
                Call
              </a>
              <a href={whatsappHref(contact.phone, whatsappText)} target="_blank" rel="noreferrer" className={outlineButtonClass}>
                WhatsApp
                <span className="sr-only"> (opens WhatsApp)</span>
              </a>
              {contact.email ? (
                <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Your Sarvalaya order ${order.number}`)}`} className={outlineButtonClass}>
                  Email
                </a>
              ) : null}
            </div>
            <div className="mt-4 border-t border-line pt-4 text-sm">
              {contact.method === "pickup" ? (
                <p className="text-cream/85">Collects from the store. No delivery address needed.</p>
              ) : (
                <>
                  <p className="text-xs tracking-[0.15em] text-cream/60 uppercase">Deliver to</p>
                  <address className="mt-1 text-cream/90 not-italic">
                    {addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </>
              )}
              {contact.note ? (
                <p className="mt-3 border-l-2 border-gold pl-3 text-cream/90">
                  <span className="block text-xs tracking-[0.15em] text-cream/60 uppercase">Customer’s note</span>
                  {contact.note}
                </p>
              ) : null}
            </div>
          </Panel>

          <Panel title={`Items (${order.items.reduce((sum, item) => sum + item.quantity, 0)})`}>
            <ul className="divide-y divide-line">
              {order.items.map((item) => {
                const image = item.product.images[0];
                return (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <span className="relative size-14 shrink-0 overflow-hidden rounded-[2px] bg-paper">
                      {image ? <Image src={image.url} alt={image.alt} fill sizes="56px" className="object-cover" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <SectionLink show={canUse(staff, "products")} href={`/admin/products/${item.product.id}`} className="block truncate font-semibold text-cream hover:text-gold">
                        {withSize(item.nameSnapshot, item.sizeSnapshot)}
                      </SectionLink>
                      <span className="block text-xs text-cream/65">
                        {item.quantity} × {formatINR(item.unitPricePaise)} · {item.variant ? `${item.variant.stock} in stock now` : "size no longer sold"}
                      </span>
                    </span>
                    <span className="font-semibold text-cream">{formatINR(item.unitPricePaise * item.quantity)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-3 flex flex-col gap-1 border-t border-line pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-cream/75">Pieces</dt>
                <dd>{formatINR(order.subtotalPaise)}</dd>
              </div>
              {order.discountPaise > 0 ? (
                <div className="flex justify-between">
                  <dt className="text-cream/75">Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                  <dd className="text-gold">−{formatINR(order.discountPaise)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-cream/75">{contact.method === "pickup" ? "Store pickup" : "Delivery"}</dt>
                <dd>
                  {contact.method === "pickup"
                    ? "Free"
                    : order.shippingPaise > 0
                      ? formatINR(order.shippingPaise)
                      : contact.deliveryFree
                        ? `Free (over ${formatINR(business.freeShippingThresholdPaise)})`
                        : order.status === "COD_PENDING"
                          ? "To agree on the call"
                          : "None"}
                </dd>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatINR(order.totalPaise)}</dd>
              </div>
              <div className="flex justify-between text-xs text-cream/65">
                <dt>Payment</dt>
                <dd>{order.paymentMethod === "COD" ? "Agreed on the call (cash, UPI or at the store)" : "Online"}</dd>
              </div>
            </dl>
            {order.status === "SHIPPED" && (order.courier || order.trackingNumber) ? (
              <p className="mt-3 text-sm text-cream/85">
                Sent {order.courier ? `by ${order.courier}` : ""}
                {order.trackingNumber ? ` · tracking ${order.trackingNumber}` : ""}
              </p>
            ) : null}
          </Panel>
        </div>

        <div className="flex flex-col gap-6 xl:sticky xl:top-6">
          <Panel title="Next step">
            {steps.length === 0 ? (
              <p className="text-sm text-cream/80">Nothing more to do: this order is {statusLabel(order.status, contact.method).toLowerCase()}.</p>
            ) : (
              <StepForms
                number={order.number}
                status={order.status}
                steps={steps}
                method={contact.method}
                deliveryFree={contact.deliveryFree}
                shortOfStock={shortOfStock.map((item) => `${withSize(item.nameSnapshot, item.sizeSnapshot)}: needs ${item.quantity}, ${item.variant?.stock ?? item.product.stock} in stock`)}
              />
            )}
          </Panel>

          <Panel title="History">
            <ol className="flex flex-col gap-3 text-sm">
              <li>
                <p className="font-semibold text-cream">Order request placed</p>
                <p className="text-xs text-cream/60">{formatDateTime(order.createdAt)} · by the customer</p>
              </li>
              {order.events.map((event) => (
                <li key={event.id}>
                  <p className="font-semibold text-cream">{event.status ? statusLabel(event.status, contact.method) : "Note"}</p>
                  {event.note ? <p className="whitespace-pre-line text-cream/85">{event.note}</p> : null}
                  <p className="text-xs text-cream/60">
                    {formatDateTime(event.createdAt)}
                    {event.staff ? ` · ${event.staff.name}` : ""}
                  </p>
                </li>
              ))}
            </ol>
            <NoteForm number={order.number} />
          </Panel>
        </div>
      </div>
    </>
  );
}
