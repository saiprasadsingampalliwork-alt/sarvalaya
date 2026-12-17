import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { formatDateTime, telHref, whatsappHref } from "@/lib/admin/orders";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { siteUrl } from "@/config/site";
import { cn } from "@/lib/cn";
import { prisma } from "@/lib/prisma";
import { EmptyState, outlineButtonClass, PageTitle, SectionLink } from "../ui";
import { CalledButton } from "./called-button";

export const metadata: Metadata = { title: "Call-backs" };

type SearchParams = Promise<{ show?: string }>;

export default function CallBacksPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Call-backs" text="People who asked to hear when a sold-out piece is back. Pieces back in stock come first: call them, then mark them called." />
      <Suspense fallback={<LogoLoader label="Loading call-backs" />}>
        <CallBackList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CallBackList({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireSection("callbacks");
  const done = (await searchParams).show === "called";

  const alerts = await prisma.stockAlert.findMany({
    where: { notifiedAt: done ? { not: null } : null },
    orderBy: done ? { notifiedAt: "desc" } : { createdAt: "asc" },
    take: done ? 100 : undefined,
    include: { product: { select: { id: true, slug: true, name: true, stock: true, isActive: true } } },
  });

  // Group by product; pieces back in stock first.
  const groups = new Map<string, { product: (typeof alerts)[number]["product"]; alerts: typeof alerts }>();
  for (const alert of alerts) {
    const group = groups.get(alert.productId) ?? { product: alert.product, alerts: [] };
    group.alerts.push(alert);
    groups.set(alert.productId, group);
  }
  const ordered = [...groups.values()].sort((a, b) => Number(b.product.stock > 0) - Number(a.product.stock > 0));

  return (
    <>
      <nav aria-label="Show">
        <ul className="flex gap-1">
          {[
            { key: false, label: "Waiting", href: "/admin/call-backs" },
            { key: true, label: "Called", href: "/admin/call-backs?show=called" },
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

      {ordered.length === 0 ? (
        <EmptyState>{done ? "Nobody has been marked called yet." : "Nobody is waiting. When a customer asks about a sold-out piece, they appear here."}</EmptyState>
      ) : (
        <div className="flex flex-col gap-5">
          {ordered.map(({ product, alerts: list }) => {
            const back = product.isActive && product.stock > 0;
            const productUrl = `${siteUrl()}/product/${product.slug}`;
            return (
              <section key={product.id} className="rounded-[4px] border border-line bg-band/50 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-semibold text-cream">
                    <SectionLink show={canUse(staff, "products")} href={`/admin/products/${product.id}`} className="hover:text-gold">
                      {product.name}
                    </SectionLink>
                  </h2>
                  <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", back ? "border-saffron bg-saffron text-on-saffron" : "border-line text-cream/70")}>
                    {back ? `Back in stock: ${product.stock}` : product.isActive ? "Still sold out" : "Hidden from the shop"}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-line">
                  {list.map((alert) => {
                    const message = `Namaste${alert.name ? ` ${alert.name.split(" ")[0]}` : ""}, this is Sarvalaya. ${product.name} is back in stock: ${productUrl}`;
                    return (
                      <li key={alert.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-cream">{alert.name || "No name given"}</span>
                          <span className="block text-sm text-cream/75">
                            {alert.phone} · asked {formatDateTime(alert.createdAt)}
                            {alert.notifiedAt ? ` · called ${formatDateTime(alert.notifiedAt)}` : ""}
                          </span>
                        </span>
                        <span className="flex flex-wrap gap-2">
                          {!done ? (
                            <>
                              <a href={telHref(alert.phone)} className={outlineButtonClass}>
                                Call
                              </a>
                              <a href={whatsappHref(alert.phone, message)} target="_blank" rel="noreferrer" className={outlineButtonClass}>
                                WhatsApp<span className="sr-only"> (opens WhatsApp)</span>
                              </a>
                            </>
                          ) : null}
                          <CalledButton id={alert.id} called={Boolean(alert.notifiedAt)} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
