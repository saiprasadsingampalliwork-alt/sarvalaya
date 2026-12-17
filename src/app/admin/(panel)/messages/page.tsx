import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { topicLabel } from "@/content/contact";
import { formatDateTime, telHref, whatsappHref } from "@/lib/admin/orders";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { cn } from "@/lib/cn";
import { formatMobile } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { EmptyState, outlineButtonClass, PageTitle, SectionLink } from "../ui";
import { HandledButton } from "./handled-button";

export const metadata: Metadata = { title: "Messages" };

type SearchParams = Promise<{ show?: string }>;

export default function MessagesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Messages" text="Sent from the Contact page. Call, WhatsApp or email the customer, then mark the message handled." />
      <Suspense fallback={<LogoLoader label="Loading messages" />}>
        <MessageList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function MessageList({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireSection("messages");
  const done = (await searchParams).show === "handled";

  const messages = await prisma.contactMessage.findMany({
    where: { handledAt: done ? { not: null } : null },
    // The inbox oldest first, so nobody waits longest; handled ones newest first.
    orderBy: done ? { handledAt: "desc" } : { createdAt: "asc" },
    take: done ? 100 : undefined,
  });
  const numbers = [...new Set(messages.map((message) => message.orderNumber).filter((number): number is string => Boolean(number)))];
  const orders = new Set(
    numbers.length ? (await prisma.order.findMany({ where: { number: { in: numbers } }, select: { number: true } })).map((order) => order.number) : [],
  );

  return (
    <>
      <nav aria-label="Show">
        <ul className="flex gap-1">
          {[
            { key: false, label: "Inbox", href: "/admin/messages" },
            { key: true, label: "Handled", href: "/admin/messages?show=handled" },
          ].map((tab) => (
            <li key={tab.label}>
              <Link
                href={tab.href}
                aria-current={tab.key === done ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center rounded-full border px-4 text-sm",
                  tab.key === done ? "border-gold bg-gold font-semibold text-ground" : "border-line text-cream/85 hover:border-gold",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {messages.length === 0 ? (
        <EmptyState>{done ? "No messages have been marked handled yet." : "The inbox is clear. Messages from the Contact page appear here."}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {messages.map((message) => {
            const firstName = message.name.split(/\s+/)[0];
            const greeting = `Namaste ${firstName}, this is Sarvalaya, replying to your message.`;
            return (
              <li key={message.id} className="rounded-[4px] border border-line bg-band/50 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-cream">{message.name}</h2>
                    <p className="mt-0.5 text-sm text-cream/75">
                      {formatMobile(message.phone)}
                      {message.email ? ` · ${message.email}` : ""} · {formatDateTime(message.createdAt)}
                    </p>
                  </div>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold text-cream/85">{topicLabel(message.topic)}</span>
                    {message.orderNumber ? (
                      orders.has(message.orderNumber) ? (
                        <SectionLink show={canUse(staff, "orders")} href={`/admin/orders/${message.orderNumber}`} className="rounded-full border border-gold px-2.5 py-0.5 text-xs font-semibold text-gold hover:bg-gold hover:text-ground">
                          {message.orderNumber}
                        </SectionLink>
                      ) : (
                        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-cream/70" title="No order has this number">
                          {message.orderNumber} (not found)
                        </span>
                      )
                    ) : null}
                  </span>
                </div>
                <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-cream">{message.message}</p>
                {message.handledAt ? (
                  <p className="mt-2 text-sm text-cream/65">
                    Handled {formatDateTime(message.handledAt)}
                    {message.handledBy ? ` by ${message.handledBy}` : ""}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  {!done ? (
                    <>
                      <a href={telHref(message.phone)} className={outlineButtonClass}>
                        Call
                      </a>
                      <a href={whatsappHref(message.phone, greeting)} target="_blank" rel="noreferrer" className={outlineButtonClass}>
                        WhatsApp<span className="sr-only"> (opens WhatsApp)</span>
                      </a>
                      {message.email ? (
                        <a href={`mailto:${message.email}?subject=${encodeURIComponent("Re: your message to Sarvalaya")}`} className={outlineButtonClass}>
                          Email
                        </a>
                      ) : null}
                    </>
                  ) : null}
                  <HandledButton id={message.id} handled={Boolean(message.handledAt)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
