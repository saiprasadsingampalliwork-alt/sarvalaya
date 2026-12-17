import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { canUse } from "@/lib/admin/sections";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { Icon } from "../../icons";
import { Panel, SectionLink } from "../../ui";
import { PhotoManager } from "./photo-manager";
import { ProductForm } from "./product-form";

export const metadata: Metadata = { title: "Product" };

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ created?: string }>;

export default function EditProductPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/products" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← All products
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the product" />}>
        <EditProduct params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditProduct({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const staff = await requireSection("products");
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const creating = id === "new";

  const [product, categories, badges, festivals] = await Promise.all([
    creating
      ? null
      : prisma.product.findUnique({
          where: { id },
          include: {
            category: { select: { name: true } },
            festivals: { select: { id: true } },
            images: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, url: true, alt: true, variantId: true, focus: true } },
            variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
            _count: { select: { stockAlerts: { where: { notifiedAt: null } }, orderItems: true } },
          },
        }),
    prisma.category.findMany({ orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], select: { id: true, name: true, isActive: true, parent: { select: { name: true } } } }),
    prisma.product.findMany({ where: { badge: { not: null } }, distinct: ["badge"], select: { badge: true } }),
    prisma.festival.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!creating && !product) notFound();

  const categoryOptions = categories
    .map((category) => ({ id: category.id, label: `${category.parent ? `${category.parent.name} › ` : ""}${category.name}${category.isActive ? "" : " (switched off)"}` }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const form = (
    <ProductForm
      key={product?.id ?? "new"}
      product={{
        id: product?.id ?? "",
        name: product?.name ?? "",
        description: product?.description ?? "",
        categoryId: product?.categoryId ?? categoryOptions[0]?.id ?? "",
        deity: product?.deity ?? "",
        material: product?.material ?? "",
        badge: product?.badge ?? "",
        sizes:
          product?.variants.map((variant) => ({
            id: variant.id,
            sizeLabel: variant.sizeLabel,
            price: String(variant.pricePaise / 100),
            mrp: variant.mrpPaise == null ? "" : String(variant.mrpPaise / 100),
            stock: String(variant.stock),
            weight: variant.weightGrams == null ? "" : String(variant.weightGrams),
          })) ?? [],
        isActive: product?.isActive ?? true,
        festivalIds: product?.festivals.map((festival) => festival.id) ?? [],
      }}
      categories={categoryOptions}
      badges={badges.map((row) => row.badge!).filter(Boolean)}
      festivals={festivals}
      canDelete={product ? product._count.orderItems === 0 : false}
    />
  );

  if (!product) {
    return (
      <>
        <div>
          <h1 className="font-serif text-3xl font-bold text-cream sm:text-4xl">Add a product</h1>
          <p className="mt-1 text-sm text-cream/70">It shows in the shop as soon as it’s saved, unless you untick “Show this piece in the shop”.</p>
        </div>
        <div className="max-w-4xl">{form}</div>
      </>
    );
  }

  return (
    <>
      {created ? (
        <p role="status" className="border-l-2 border-gold pl-3 text-sm text-cream">
          Product added. You can add more photos or change anything below.
        </p>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.18em] text-gold uppercase">{product.category.name}</p>
          <h1 className="font-serif text-3xl font-bold text-cream sm:text-4xl">{product.name}</h1>
          <p className="mt-1 text-sm text-cream/70">
            In {product._count.orderItems} order{product._count.orderItems === 1 ? "" : "s"}
            {product._count.stockAlerts > 0 ? (
              <>
                {" · "}
                <SectionLink show={canUse(staff, "callbacks")} href="/admin/call-backs" className="text-saffron underline underline-offset-2">
                  {product._count.stockAlerts} waiting for it to come back
                </SectionLink>
              </>
            ) : null}
          </p>
        </div>
        {product.isActive ? (
          <Link href={`/product/${product.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm text-gold underline underline-offset-4">
            <Icon name="external" className="size-4" />
            View in the shop<span className="sr-only"> (opens in a new tab)</span>
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {form}
        <Panel title={`Photos (${product.images.length})`} className="xl:sticky xl:top-6">
          <PhotoManager productId={product.id} photos={product.images} sizes={product.variants.length > 1 ? product.variants.map((variant) => ({ id: variant.id, label: variant.sizeLabel })) : []} />
        </Panel>
      </div>
    </>
  );
}
