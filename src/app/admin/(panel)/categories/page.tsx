import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { Icon } from "../icons";
import { EmptyState, PageTitle, primaryButtonClass } from "../ui";
import { GroupItem, type GroupRow } from "./group-ui";

export const metadata: Metadata = { title: "Categories" };

type SearchParams = Promise<{ saved?: string }>;

export default function CategoriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Categories"
        text="The shop’s two levels: top-level categories (in the header’s Shop menu) and the sub-categories inside them. The order here is the order in the menu."
        actions={
          <Link href="/admin/categories/new" className={primaryButtonClass}>
            <Icon name="plus" className="mr-1.5 size-4" />
            Add a category
          </Link>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading categories" />}>
        <CategoryTree searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryTree({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("categories");
  const saved = (await searchParams).saved === "1";
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, imageUrl: true, isActive: true, parentId: true, _count: { select: { products: true } } },
  });

  const row = (category: (typeof categories)[number]): GroupRow => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    imageUrl: category.imageUrl,
    isActive: category.isActive,
    products: category._count.products,
  });
  const tree = categories.filter((category) => !category.parentId).map((top) => ({ ...row(top), children: categories.filter((child) => child.parentId === top.id).map(row) }));

  return (
    <>
      {saved ? (
        <p role="status" className="border-l-2 border-gold pl-3 text-sm text-cream">
          Saved. The shop’s menu and pages show the change now.
        </p>
      ) : null}
      {tree.length === 0 ? (
        <EmptyState>No categories yet.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {tree.map((top, index) => (
            <GroupItem key={top.id} kind="category" row={top} index={index} count={tree.length} />
          ))}
        </ul>
      )}
    </>
  );
}
