import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import type { Prisma } from "@/generated/prisma/client";
import { findTab, formatDateTime, orderTabs, readContact } from "@/lib/admin/orders";
import { requireSection } from "@/lib/admin/session";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { withSize } from "@/lib/variants";
import { EmptyState, MethodTag, PageTitle, StatusBadge, inputClass, outlineButtonClass } from "../ui";

export const metadata: Metadata = { title: "Orders" };

const pageSize = 30;

type SearchParams = Promise<{ tab?: string; q?: string; page?: string }>;

export default function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Orders" text="Open an order to call the customer and move it along. The order waiting longest is at the top." />
      <Suspense fallback={<LogoLoader label="Loading orders" />}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** Order ids whose number, customer name or phone contains the search text. */
async function searchIds(q: string) {
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const digits = q.replace(/\D/g, "");
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Order"
    WHERE "number" ILIKE ${like}
       OR "addressSnapshot"->>'name' ILIKE ${like}
       OR "addressSnapshot"->>'email' ILIKE ${like}
       OR (${digits.length >= 4} AND regexp_replace(COALESCE("addressSnapshot"->>'phone', ''), '\\D', '', 'g') LIKE ${`%${digits}%`})
    LIMIT 500`;
  return rows.map((row) => row.id);
}

async function OrderList({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("orders");
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 80);
  // A search looks through every order, whatever tab is open.
  const tab = q ? orderTabs.find((t) => t.key === "all")! : findTab(params.tab);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  const where: Prisma.OrderWhereInput = {
    ...(tab.statuses ? { status: { in: [...tab.statuses] } } : {}),
    ...(q ? { id: { in: await searchIds(q) } } : {}),
  };

  const [orders, total, tabCounts] = await Promise.all([
    prisma.order.findMany({
      where,
      // Work queues oldest first, so the longest-waiting customer is at the top.
      orderBy: { createdAt: tab.key === "all" || tab.key === "done" || tab.key === "cancelled" ? "desc" : "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        number: true,
        status: true,
        totalPaise: true,
        createdAt: true,
        addressSnapshot: true,
        items: { select: { nameSnapshot: true, sizeSnapshot: true, quantity: true }, orderBy: { id: "asc" } },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countFor = (statuses: readonly string[] | null) =>
    tabCounts.filter((row) => !statuses || statuses.includes(row.status)).reduce((sum, row) => sum + row._count._all, 0);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (next: Record<string, string | number | undefined>) => {
    const query = new URLSearchParams();
    const merged = { tab: tab.key, q: q || undefined, ...next };
    for (const [key, value] of Object.entries(merged)) if (value !== undefined && value !== "" && !(key === "page" && String(value) === "1")) query.set(key, String(value));
    return `/admin/orders?${query}`;
  };

  return (
    <>
      <form action="/admin/orders" className="flex max-w-xl gap-2" role="search">
        <label htmlFor="order-search" className="sr-only">
          Search orders
        </label>
        <input id="order-search" name="q" type="search" defaultValue={q} placeholder="Order number, name or phone" className={inputClass} />
        <button type="submit" className={outlineButtonClass}>
          Search
        </button>
      </form>

      {q ? (
        <p className="text-sm text-cream/75">
          {total} order{total === 1 ? "" : "s"} matching “{q}”.{" "}
          <Link href="/admin/orders" className="text-gold underline underline-offset-4">
            Clear the search
          </Link>
        </p>
      ) : (
        <nav aria-label="Order status">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {orderTabs.map((item) => {
              const n = countFor(item.statuses);
              const current = item.key === tab.key;
              return (
                <li key={item.key} className="shrink-0">
                  <Link
                    href={`/admin/orders?tab=${item.key}`}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm whitespace-nowrap",
                      current ? "border-gold bg-gold font-semibold text-ground" : "border-line text-cream/85 hover:border-gold",
                    )}
                  >
                    {item.label}
                    <span className={cn("text-xs", current ? "text-ground/75" : "text-cream/60")}>{n}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      {orders.length === 0 ? (
        <EmptyState>{q ? "No orders match that search." : "Nothing here right now."}</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {orders.map((order) => {
            const contact = readContact(order.addressSnapshot);
            const items = order.items.map((item) => `${item.quantity} × ${withSize(item.nameSnapshot, item.sizeSnapshot)}`).join(", ");
            return (
              <li key={order.number}>
                <Link
                  href={`/admin/orders/${order.number}`}
                  className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-[4px] border border-line bg-band/50 p-4 transition-colors hover:border-gold sm:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-semibold text-cream">{contact.name}</span>
                      <MethodTag method={contact.method} />
                    </span>
                    <span className="mt-0.5 block text-xs text-cream/65">
                      {order.number} · placed {formatDateTime(order.createdAt)}
                      {contact.method === "delivery" && contact.city ? ` · ${contact.city}` : ""}
                    </span>
                    <span className="mt-1.5 block truncate text-sm text-cream/85">{items}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                    <StatusBadge status={order.status} method={contact.method} />
                    <span className="font-semibold text-cream">{formatINR(order.totalPaise)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className={outlineButtonClass}>
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-cream/70">
            Page {page} of {pages}
          </span>
          {page < pages ? (
            <Link href={href({ page: page + 1 })} className={outlineButtonClass}>
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}
