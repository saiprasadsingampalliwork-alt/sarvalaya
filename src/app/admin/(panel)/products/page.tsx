import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { readSettings } from "@/lib/settings";
import type { Prisma } from "@/generated/prisma/client";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { Icon } from "../icons";
import { EmptyState, inputClass, outlineButtonClass, PageTitle, primaryButtonClass, SectionLink } from "../ui";
import { ActiveSwitch, StockEditor } from "./stock-controls";

export const metadata: Metadata = { title: "Products & stock" };

type FilterKey = "all" | "low" | "sold-out" | "hidden";

type SearchParams = Promise<{ show?: string; q?: string }>;

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Products & stock"
        text="Update stock after a count, a delivery from the maker or a sale in the store. Hide a piece to take it off the shop without losing its orders."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/bulk" className={outlineButtonClass}>
              Add many
            </Link>
            <Link href="/admin/products/new" className={primaryButtonClass}>
              <Icon name="plus" className="mr-1.5 size-4" />
              Add a product
            </Link>
          </div>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading products" />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ProductList({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireSection("products");
  const { business } = await readSettings();
  const filters = [
    { key: "all", label: "All" },
    { key: "low", label: `Low stock (${business.lowStockThreshold} or fewer)` },
    { key: "sold-out", label: "Sold out" },
    { key: "hidden", label: "Hidden from the shop" },
  ] satisfies { key: FilterKey; label: string }[];
  const params = await searchParams;
  const show = filters.find((filter) => filter.key === params.show)?.key ?? "all";
  const q = (params.q ?? "").trim().slice(0, 80);

  const where: Prisma.ProductWhereInput = {
    // Drafts from bulk uploads are finished on their own page.
    isDraft: false,
    // A size running low (or out) counts, even when other sizes are in stock.
    ...(show === "low" ? { isActive: true, variants: { some: { stock: { lte: business.lowStockThreshold } } } } : {}),
    ...(show === "sold-out" ? { variants: { some: { stock: { lte: 0 } } } } : {}),
    ...(show === "hidden" ? { isActive: false } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
            { deity: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const products = await prisma.product.findMany({
    where,
    orderBy: show === "low" || show === "sold-out" ? [{ stock: "asc" }, { name: "asc" }] : [{ name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      pricePaise: true,
      stock: true,
      isActive: true,
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, alt: true } },
      _count: { select: { stockAlerts: { where: { notifiedAt: null } } } },
      variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, sizeLabel: true, stock: true, pricePaise: true } },
    },
  });

  const drafts = await prisma.product.count({ where: { isDraft: true } });

  return (
    <>
      {drafts ? (
        <p className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-gold/60 bg-gold/10 px-4 py-3 text-sm text-cream">
          {drafts} draft{drafts === 1 ? " is" : "s are"} waiting for prices and descriptions before going on the shop.
          <Link href="/admin/products/bulk" className="text-gold underline underline-offset-4">
            Finish the drafts
          </Link>
        </p>
      ) : null}
      <div className="flex flex-col gap-3">
        <form action="/admin/products" className="flex max-w-xl gap-2" role="search">
          <input type="hidden" name="show" value={show} />
          <label htmlFor="product-search" className="sr-only">
            Search products
          </label>
          <input id="product-search" name="q" type="search" defaultValue={q} placeholder="Name or deity" className={inputClass} />
          <button type="submit" className={outlineButtonClass}>
            Search
          </button>
        </form>
        <nav aria-label="Show">
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
            {filters.map((filter) => (
              <li key={filter.key} className="shrink-0">
                <Link
                  href={`/admin/products?show=${filter.key}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                  aria-current={filter.key === show ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center rounded-full border px-4 text-sm whitespace-nowrap",
                    filter.key === show ? "border-gold bg-gold font-semibold text-ground" : "border-line text-cream/85 hover:border-gold",
                  )}
                >
                  {filter.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <p className="text-sm text-cream/70">
        {products.length} product{products.length === 1 ? "" : "s"}
      </p>

      {products.length === 0 ? (
        <EmptyState>No products here.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-2">
          {products.map((product) => {
            const image = product.images[0];
            return (
              <li
                key={product.id}
                className={cn(
                  "grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 rounded-[4px] border border-line bg-band/50 p-3 md:grid-cols-[3.5rem_minmax(0,1fr)_auto_auto]",
                  !product.isActive && "opacity-75",
                )}
              >
                <span className="relative size-14 overflow-hidden rounded-[2px] bg-paper">
                  {image ? <Image src={image.url} alt={image.alt} fill sizes="56px" className="object-cover" /> : null}
                </span>
                <span className="min-w-0">
                  <Link href={`/admin/products/${product.id}`} className="block truncate font-semibold text-cream hover:text-gold">
                    {product.name}
                  </Link>
                  <span className="block text-xs text-cream/65">
                    {product.category.name} · {product.variants.length > 1 ? `${product.variants.length} sizes from ` : ""}
                    {formatINR(product.pricePaise)}
                    {product._count.stockAlerts > 0 ? (
                      <SectionLink show={canUse(staff, "callbacks")} href="/admin/call-backs" className="ml-1 text-saffron underline underline-offset-2">
                        · {product._count.stockAlerts} waiting for it
                      </SectionLink>
                    ) : null}
                  </span>
                </span>
                <span className="col-span-2 flex flex-col gap-1.5 md:col-span-1">
                  {product.variants.map((variant) => (
                    <StockEditor
                      key={variant.id}
                      id={variant.id}
                      stock={variant.stock}
                      name={product.variants.length > 1 ? `${product.name}, ${variant.sizeLabel}` : product.name}
                      size={product.variants.length > 1 ? variant.sizeLabel : undefined}
                    />
                  ))}
                </span>
                <span className="col-span-2 flex items-center justify-between gap-4 md:col-span-1">
                  <ActiveSwitch id={product.id} isActive={product.isActive} name={product.name} />
                  <Link href={`/admin/products/${product.id}`} className="inline-flex min-h-9 items-center rounded-[3px] border border-gold px-3 text-sm text-gold hover:bg-gold hover:text-ground">
                    Edit
                  </Link>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
