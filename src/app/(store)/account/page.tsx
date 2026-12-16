import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Container } from "@/components/ui/container";
import { customerStatus } from "@/lib/account/orders";
import { requireCustomer } from "@/lib/account/session";
import { formatINR } from "@/lib/format-inr";
import { formatMobile } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { whatsappChoice } from "@/lib/whatsapp/contacts";
import { setWhatsappOffers, signOutCustomer } from "./actions";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default function AccountPage() {
  return (
    <Container className="py-12 sm:py-16">
      <Suspense fallback={<LogoLoader label="Loading your account" />}>
        <Account />
      </Suspense>
    </Container>
  );
}

async function Account() {
  const customer = await requireCustomer();
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { number: true, status: true, totalPaise: true, createdAt: true, addressSnapshot: true, _count: { select: { items: true } } },
  });
  const firstName = customer.name.split(/\s+/)[0];
  const { offers, stopped } = await whatsappChoice(customer.phone);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">Namaste, {firstName}</h1>
          <p className="mt-3 text-cream/80">
            {customer.email} · {formatMobile(customer.phone)}
          </p>
        </div>
        <form action={signOutCustomer}>
          <SubmitButton variant="outline" busyText="Signing out…">
            Sign out
          </SubmitButton>
        </form>
      </div>

      {/* TODO_CONFIRM: wording is ours, not the client's. */}
      <section aria-labelledby="whatsapp-title" className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-line bg-band/50 px-5 py-4">
        <div>
          <h2 id="whatsapp-title" className="font-semibold text-cream">
            Offers on WhatsApp
          </h2>
          <p className="mt-1 text-sm text-cream/75">
            {offers ? `On: we send offers and festival news to ${formatMobile(customer.phone)}.` : "Off: we only send updates about your orders."}
          </p>
          {stopped ? (
            <p className="mt-1 text-sm text-saffron">You replied STOP, so we send no WhatsApp messages to this number at all. Reply START to our WhatsApp to get them again.</p>
          ) : null}
        </div>
        <form action={setWhatsappOffers}>
          <input type="hidden" name="offers" value={offers ? "off" : "on"} />
          <SubmitButton variant="outline" busyText="Saving…">
            {offers ? "Turn off" : "Turn on"}
          </SubmitButton>
        </form>
      </section>

      <section aria-labelledby="orders-title" className="flex flex-col gap-4">
        <h2 id="orders-title" className="font-serif text-2xl font-bold text-cream">
          Your orders
        </h2>
        {orders.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-line px-6 py-10 text-center">
            <p className="text-cream/80">No orders yet. Orders you place while signed in show up here.</p>
            <div className="mt-6">
              <Button href="/shop">Browse the shop</Button>
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => {
              const method = (order.addressSnapshot as { method?: "delivery" | "pickup" } | null)?.method ?? "delivery";
              return (
                <li key={order.number}>
                  <Link href={`/order/${order.number}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[4px] border border-line bg-band/50 px-5 py-4 hover:border-gold">
                    <span>
                      <span className="block font-semibold text-gold">{order.number}</span>
                      <span className="block text-sm text-cream/70">
                        {dateFormat.format(order.createdAt)} · {order._count.items} piece{order._count.items === 1 ? "" : "s"} · {method === "pickup" ? "Store pickup" : "Delivery"}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold text-cream">{formatINR(order.totalPaise)}</span>
                      <span className="block text-sm text-cream/75">{customerStatus(order.status, method)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
