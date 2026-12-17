import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { customerOrders } from "@/lib/admin/customers";
import { formatDate, readContact, telHref, whatsappHref } from "@/lib/admin/orders";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { formatINR } from "@/lib/format-inr";
import { withSize } from "@/lib/variants";
import { Panel, SectionLink, StatusBadge } from "../../ui";

export const metadata: Metadata = { title: "Customer" };

type Params = Promise<{ phone: string }>;

export default function CustomerPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/customers" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Customers
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the customer" />}>
        <Customer params={params} />
      </Suspense>
    </div>
  );
}

async function Customer({ params }: { params: Params }) {
  const staff = await requireSection("customers");
  const { phone } = await params;
  const orders = await customerOrders(phone);
  if (orders.length === 0) notFound();

  const latest = readContact(orders[0].addressSnapshot);
  const counted = orders.filter((order) => !["CANCELLED", "REFUNDED"].includes(order.status));
  const spent = counted.reduce((sum, order) => sum + order.totalPaise, 0);
  const pieces = new Map<string, number>();
  for (const order of counted) for (const item of order.items) {
    const name = withSize(item.nameSnapshot, item.sizeSnapshot);
    pieces.set(name, (pieces.get(name) ?? 0) + item.quantity);
  }
  const favourites = [...pieces.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const addresses = [...new Set(orders.map((order) => readContact(order.addressSnapshot)).filter((contact) => contact.address).map((contact) => [contact.address, contact.city, contact.state, contact.pincode].filter(Boolean).join(", ")))];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-cream sm:text-4xl">{latest.name}</h1>
          <p className="mt-1 text-sm text-cream/70">
            {phone}
            {latest.email ? ` · ${latest.email}` : ""} · customer since {formatDate(orders[orders.length - 1].createdAt)}
          </p>
        </div>
        <span className="flex gap-2">
          <a href={telHref(phone)} className="min-h-10 rounded-[3px] border border-gold px-4 py-2 text-sm text-gold hover:bg-gold hover:text-ground">
            Call
          </a>
          <a href={whatsappHref(phone, `Namaste ${latest.name.split(" ")[0]}, this is Sarvalaya.`)} target="_blank" rel="noreferrer" className="min-h-10 rounded-[3px] border border-gold px-4 py-2 text-sm text-gold hover:bg-gold hover:text-ground">
            WhatsApp
          </a>
        </span>
      </div>
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Orders", value: String(orders.length) },
          { label: "Spent", value: formatINR(spent) },
          { label: "Average order", value: counted.length ? formatINR(Math.round(spent / counted.length)) : formatINR(0) },
        ].map((tile) => (
          <div key={tile.label} className="rounded-[6px] border border-line bg-band/60 p-3 sm:p-4">
            <dt className="text-[0.7rem] leading-snug tracking-[0.1em] text-cream/60 uppercase sm:text-xs sm:tracking-[0.15em]">{tile.label}</dt>
            <dd className="mt-1 font-serif text-xl font-bold text-cream tabular-nums sm:text-3xl">{tile.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Orders" className="rounded-[6px]">
          <ul className="flex flex-col divide-y divide-line">
            {orders.map((order) => {
              const contact = readContact(order.addressSnapshot);
              return (
                <li key={order.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <SectionLink show={canUse(staff, "orders")} href={`/admin/orders/${order.number}`} className="font-mono text-sm font-semibold text-gold hover:underline">
                    {order.number}
                  </SectionLink>
                  <StatusBadge status={order.status} method={contact.method} />
                  <span className="text-sm text-cream/70">{formatDate(order.createdAt)}</span>
                  <span className="ml-auto font-semibold text-cream tabular-nums">{formatINR(order.totalPaise)}</span>
                  <span className="w-full truncate text-xs text-cream/60">{order.items.map((item) => `${item.quantity} × ${withSize(item.nameSnapshot, item.sizeSnapshot)}`).join(", ")}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
        <div className="flex flex-col gap-6">
          {favourites.length > 0 ? (
            <Panel title="Bought most" className="rounded-[6px]">
              <ul className="flex flex-col gap-1.5 text-sm">
                {favourites.map(([name, quantity]) => (
                  <li key={name} className="flex justify-between gap-3">
                    <span className="truncate text-cream">{name}</span>
                    <span className="text-cream/70 tabular-nums">× {quantity}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
          <Panel title="Addresses used" className="rounded-[6px]">
            {addresses.length === 0 ? (
              <p className="text-sm text-cream/70">Only store pickups so far.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm text-cream/85">
                {addresses.map((address) => (
                  <li key={address}>{address}</li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
