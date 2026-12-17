import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { formatDateTime, readContact } from "@/lib/admin/orders";
import { allowedSections, canUse, type PanelSection } from "@/lib/admin/sections";
import { requireStaff } from "@/lib/admin/session";
import { startOfIndianDay } from "@/lib/admin/time";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { readSettings } from "@/lib/settings";
import { DailyBars, StackedBar, type DayPoint } from "./charts";
import { Icon, type IconName } from "./icons";
import { EmptyState, Panel, SectionLink, StatusBadge } from "./ui";

export const metadata: Metadata = { title: "Overview" };

const periods = [
  { key: "7", days: 7, label: "7 days" },
  { key: "30", days: 30, label: "30 days" },
  { key: "90", days: 90, label: "90 days" },
] as const;

type SearchParams = Promise<{ period?: string }>;

export default function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<LogoLoader label="Loading the overview" />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** Percentage change, or null when there is nothing to compare with. */
function change(now: number, before: number) {
  if (before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}

async function Overview({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireStaff();
  // Signing in lands here; staff without the overview go to the first section they can use.
  if (!canUse(staff, "overview")) redirect(allowedSections(staff)[0]?.href ?? "/admin/no-access");
  const { business } = await readSettings();
  const requested = (await searchParams).period;
  const period = periods.find((item) => item.key === requested) ?? periods[1];
  const from = startOfIndianDay(period.days - 1);
  const previousFrom = startOfIndianDay(period.days * 2 - 1);
  const counted = { status: { notIn: ["CANCELLED", "REFUNDED"] as ("CANCELLED" | "REFUNDED")[] } };

  const [current, previous, daily, byStatus, waiting, readyCallbacks, waitingCallbacks, lowStock, topSellers, recent, customers] = await Promise.all([
    prisma.order.aggregate({ where: { createdAt: { gte: from }, ...counted }, _count: { _all: true }, _sum: { totalPaise: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: previousFrom, lt: from }, ...counted }, _count: { _all: true }, _sum: { totalPaise: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: from }, ...counted }, select: { createdAt: true, totalPaise: true } }),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: from } }, _count: { _all: true } }),
    prisma.order.groupBy({ by: ["status"], where: { status: { in: ["COD_PENDING", "PAID", "CONFIRMED", "PACKED"] } }, _count: { _all: true } }),
    prisma.stockAlert.count({ where: { notifiedAt: null, product: { isActive: true, stock: { gt: 0 } } } }),
    prisma.stockAlert.count({ where: { notifiedAt: null } }),
    // Per size: a piece whose 12-inch size is sold out shows here even if the 8-inch is in stock.
    prisma.productVariant.findMany({
      where: { stock: { lte: business.lowStockThreshold }, product: { isActive: true } },
      orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
      select: {
        id: true,
        stock: true,
        sizeLabel: true,
        product: { select: { id: true, name: true, _count: { select: { variants: true, stockAlerts: { where: { notifiedAt: null } } } } } },
      },
      take: 6,
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { order: { createdAt: { gte: from }, ...counted } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { number: true, status: true, totalPaise: true, createdAt: true, addressSnapshot: true, _count: { select: { items: true } } },
    }),
    prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(DISTINCT regexp_replace(COALESCE("addressSnapshot"->>'phone', ''), '\\D', '', 'g')) AS count
      FROM "Order" WHERE "createdAt" >= ${from} AND "status" NOT IN ('CANCELLED', 'REFUNDED')`,
  ]);

  const sellerProducts = await prisma.product.findMany({
    where: { id: { in: topSellers.map((row) => row.productId) } },
    select: { id: true, name: true, pricePaise: true, images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } } },
  });

  // One bar per day, including days with no orders.
  const totals = new Map<string, { value: number; orders: number }>();
  for (const order of daily) {
    const key = dayKey.format(order.createdAt);
    const day = totals.get(key) ?? { value: 0, orders: 0 };
    day.value += order.totalPaise;
    day.orders += 1;
    totals.set(key, day);
  }
  const points: DayPoint[] = Array.from({ length: period.days }, (_, index) => {
    const date = new Date(from.getTime() + index * 86_400_000 + 12 * 3_600_000);
    const day = totals.get(dayKey.format(date));
    return { date, label: dayLabel.format(date), valuePaise: day?.value ?? 0, orders: day?.orders ?? 0 };
  });

  const sales = current._sum.totalPaise ?? 0;
  const orders = current._count._all;
  const average = orders ? Math.round(sales / orders) : 0;
  const previousSales = previous._sum.totalPaise ?? 0;
  const previousOrders = previous._count._all;
  const waitingCount = (...statuses: string[]) => waiting.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row._count._all, 0);
  const statusCount = (...statuses: string[]) => byStatus.filter((row) => statuses.includes(row.status)).reduce((sum, row) => sum + row._count._all, 0);

  const kpis: { label: string; value: string; delta: number | null; icon: IconName }[] = [
    { label: "Order value", value: formatINR(sales), delta: change(sales, previousSales), icon: "rupee" },
    { label: "Orders", value: String(orders), delta: change(orders, previousOrders), icon: "orders" },
    { label: "Average order", value: formatINR(average), delta: change(average, previousOrders ? Math.round(previousSales / previousOrders) : 0), icon: "sparkle" },
    { label: "Customers", value: String(Number(customers[0]?.count ?? 0)), delta: null, icon: "customers" },
  ];

  const todo: { label: string; value: number; href: string; hint: string; icon: IconName; section: PanelSection }[] = [
    { label: "To call", value: waitingCount("COD_PENDING", "PAID"), href: "/admin/orders?tab=to-call", hint: "Agree the charge and payment", icon: "callbacks", section: "orders" },
    { label: "To pack", value: waitingCount("CONFIRMED"), href: "/admin/orders?tab=to-pack", hint: "Confirmed, not packed", icon: "products", section: "orders" },
    { label: "To ship or hand over", value: waitingCount("PACKED"), href: "/admin/orders?tab=to-send", hint: "Packed or at the store", icon: "orders", section: "orders" },
    { label: "Call-backs ready", value: readyCallbacks, href: "/admin/call-backs", hint: `${waitingCallbacks} waiting in all`, icon: "alert", section: "callbacks" },
  ];

  const quick = (
    [
      { label: "Add a product", href: "/admin/products/new", icon: "plus", section: "products" },
      { label: "Edit the homepage", href: "/admin/homepage", icon: "homepage", section: "homepage" },
      { label: "New discount code", href: "/admin/discounts/new", icon: "discounts", section: "discounts" },
      { label: "Store settings", href: "/admin/settings", icon: "settings", section: "settings" },
    ] satisfies { label: string; href: string; icon: IconName; section: PanelSection }[]
  ).filter((item) => canUse(staff, item.section));

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-gold">{new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(new Date())}</p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-cream sm:text-4xl">
            {greeting()}, {staff.name.split(" ")[0]}
          </h1>
        </div>
        <nav aria-label="Period" className="flex rounded-full border border-line p-1">
          {periods.map((item) => (
            <Link
              key={item.key}
              href={`/admin?period=${item.key}`}
              aria-current={item.key === period.key ? "page" : undefined}
              className={cn("rounded-full px-3.5 py-1.5 text-sm", item.key === period.key ? "bg-gold font-semibold text-ground" : "text-cream/75 hover:text-cream")}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {todo.map((tile) => (
          <li key={tile.label}>
            <SectionLink
              show={canUse(staff, tile.section)}
              href={tile.href}
              className={cn(
                "flex h-full items-start gap-3 rounded-[6px] border p-4 transition-colors sm:p-5",
                tile.value > 0 ? "border-saffron/70 bg-saffron/10 hover:border-saffron" : "border-line bg-band/50 hover:border-gold",
              )}
            >
              <span className={cn("hidden size-10 shrink-0 items-center justify-center rounded-full sm:flex", tile.value > 0 ? "bg-saffron text-on-saffron" : "bg-band text-gold")}>
                <Icon name={tile.icon} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-cream/80">{tile.label}</span>
                <span className={cn("block font-serif text-3xl leading-tight font-bold", tile.value > 0 ? "text-saffron" : "text-cream")}>{tile.value}</span>
                <span className="block text-xs text-cream/60">{tile.hint}</span>
              </span>
            </SectionLink>
          </li>
        ))}
      </ul>

      <section aria-labelledby="sales-title" className="rounded-[6px] border border-line bg-band/40 p-4 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="sales-title" className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
            Last {period.label}
          </h2>
          <p className="text-xs text-cream/60">Compared with the {period.label} before · cancelled orders left out</p>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div key={kpi.label}>
              <dt className="flex items-center gap-1.5 text-sm text-cream/70">
                <Icon name={kpi.icon} className="size-4 text-gold" />
                {kpi.label}
              </dt>
              <dd className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="font-serif text-3xl font-bold text-cream">{kpi.value}</span>
                {kpi.delta !== null ? (
                  <span className={cn("text-xs font-semibold", kpi.delta >= 0 ? "text-gold" : "text-saffron")}>
                    {kpi.delta >= 0 ? "▲" : "▼"} {Math.abs(kpi.delta)}%
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-6">
          <DailyBars points={points} caption={`Order value per day over the last ${period.label}`} />
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel title="Orders by stage" className="rounded-[6px]">
          <StackedBar
            parts={[
              { label: "To call", value: statusCount("COD_PENDING", "PAID"), color: "var(--saffron)" },
              { label: "To pack", value: statusCount("CONFIRMED"), color: "var(--gold)" },
              { label: "To ship / collect", value: statusCount("PACKED"), color: "color-mix(in oklab, var(--gold) 60%, var(--cream))" },
              { label: "Shipped", value: statusCount("SHIPPED"), color: "color-mix(in oklab, var(--gold) 45%, var(--ground))" },
              { label: "Done", value: statusCount("DELIVERED"), color: "var(--cream)" },
              { label: "Cancelled", value: statusCount("CANCELLED", "REFUNDED"), color: "var(--line)" },
            ]}
          />
        </Panel>

        <Panel title="Top sellers" className="rounded-[6px]">
          {topSellers.length === 0 ? (
            <EmptyState>No pieces sold in this period yet.</EmptyState>
          ) : (
            <ol className="flex flex-col gap-3">
              {topSellers.map((row, index) => {
                const product = sellerProducts.find((item) => item.id === row.productId);
                if (!product) return null;
                const image = product.images[0];
                return (
                  <li key={row.productId}>
                    <SectionLink show={canUse(staff, "products")} href={`/admin/products/${product.id}`} className="flex items-center gap-3 hover:text-gold">
                      <span className="w-4 text-sm text-cream/50">{index + 1}</span>
                      <span className="relative size-10 shrink-0 overflow-hidden rounded-[3px] bg-paper">
                        {image ? <Image src={image.url} alt="" fill sizes="40px" className="object-cover" /> : null}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm text-cream">{product.name}</span>
                      <span className="text-sm font-semibold text-cream">{row._sum.quantity} sold</span>
                    </SectionLink>
                  </li>
                );
              })}
            </ol>
          )}
        </Panel>

        <Panel title={`Low stock (${business.lowStockThreshold} or fewer)`} className="rounded-[6px]" action={canUse(staff, "products") ? <Link href="/admin/products?show=low" className="text-sm text-gold underline underline-offset-4">All</Link> : undefined}>
          {lowStock.length === 0 ? (
            <EmptyState>Every piece has more than {business.lowStockThreshold} in stock.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {lowStock.map((variant) => (
                <li key={variant.id}>
                  <SectionLink show={canUse(staff, "products")} href={`/admin/products/${variant.product.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-gold">
                    <span className="min-w-0 flex-1 truncate">
                      {variant.product.name}
                      {variant.product._count.variants > 1 ? <span className="text-cream/60">, {variant.sizeLabel}</span> : null}
                    </span>
                    {variant.product._count.stockAlerts > 0 ? <span className="text-xs text-cream/65">{variant.product._count.stockAlerts} waiting</span> : null}
                    <span className={variant.stock === 0 ? "font-semibold text-saffron" : "font-semibold text-cream"}>{variant.stock === 0 ? "Sold out" : `${variant.stock} left`}</span>
                  </SectionLink>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Panel title="Latest orders" className="rounded-[6px]" action={canUse(staff, "orders") ? <Link href="/admin/orders?tab=all" className="text-sm text-gold underline underline-offset-4">All orders</Link> : undefined}>
          {recent.length === 0 ? (
            <EmptyState>No orders yet. They appear here as soon as a customer places one.</EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((order) => {
                const contact = readContact(order.addressSnapshot);
                return (
                  <li key={order.number}>
                    <SectionLink show={canUse(staff, "orders")} href={`/admin/orders/${order.number}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:text-gold">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-band text-sm font-semibold text-gold">{contact.name.slice(0, 1).toUpperCase()}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-cream">{contact.name}</span>
                        <span className="block text-xs text-cream/65">
                          {order.number} · {formatDateTime(order.createdAt)} · {order._count.items} item{order._count.items === 1 ? "" : "s"}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <StatusBadge status={order.status} method={contact.method} />
                        <span className="text-sm text-cream/85">{formatINR(order.totalPaise)}</span>
                      </span>
                    </SectionLink>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        {quick.length > 0 ? (
        <Panel title="Quick actions" className="rounded-[6px]">
          <ul className="grid grid-cols-2 gap-2.5">
            {quick.map((action) => (
              <li key={action.href}>
                <Link href={action.href} className="flex h-full flex-col gap-2 rounded-[4px] border border-line p-3.5 text-sm text-cream transition-colors hover:border-gold hover:text-gold">
                  <Icon name={action.icon} className="text-gold" />
                  {action.label}
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        ) : null}
      </div>
    </div>
  );
}
