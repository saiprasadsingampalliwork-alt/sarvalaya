import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Panel } from "../../ui";
import { BulkAdd } from "./bulk-add";
import { DraftsTable, type Draft } from "./drafts-table";

export const metadata: Metadata = { title: "Add many products" };

const rupees = (paise: number | null) => (paise ? String(paise / 100) : "");

export default function BulkPage() {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/products" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← All products
      </Link>
      <PageTitle
        title="Add many products"
        text="Upload a batch of photos or a spreadsheet. Each piece arrives as a draft, hidden from customers, so you can fill in prices and descriptions below and publish them when they’re ready."
      />
      <Suspense fallback={<LogoLoader label="Loading drafts" />}>
        <BulkContent />
      </Suspense>
    </div>
  );
}

async function BulkContent() {
  await requireSection("products");
  const [categories, drafts] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }], select: { id: true, name: true, slug: true, isActive: true, parent: { select: { name: true } } } }),
    prisma.product.findMany({
      where: { isDraft: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      take: 500,
      select: {
        id: true,
        name: true,
        categoryId: true,
        description: true,
        deity: true,
        material: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true, focus: true } },
        _count: { select: { images: true } },
        variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { sizeLabel: true, pricePaise: true, mrpPaise: true, stock: true } },
      },
    }),
  ]);
  const options = categories.map((category) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    label: `${category.parent ? `${category.parent.name} › ` : ""}${category.name}${category.isActive ? "" : " (switched off)"}`,
  }));
  const rows: Draft[] = drafts.map((draft) => ({
    id: draft.id,
    name: draft.name,
    categoryId: draft.categoryId,
    description: draft.description,
    deity: draft.deity ?? "",
    material: draft.material ?? "",
    image: draft.images[0] ?? null,
    photoCount: draft._count.images,
    sizes: draft.variants.map((variant) => ({ label: variant.sizeLabel, price: rupees(variant.pricePaise), mrp: rupees(variant.mrpPaise), stock: String(variant.stock) })),
  }));

  return (
    <>
      <Panel title="Add pieces" className="rounded-[6px]">
        <BulkAdd categories={options} />
      </Panel>
      <Panel title={`Drafts (${rows.length})`} className="rounded-[6px]">
        <DraftsTable drafts={rows} categories={options} />
      </Panel>
    </>
  );
}
