import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { PageTitle } from "../../ui";
import { GroupForm } from "../group-ui";

export const metadata: Metadata = { title: "Category" };

type Params = Promise<{ id: string }>;

export default function CategoryPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/categories" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Categories
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the category" />}>
        <EditCategory params={params} />
      </Suspense>
    </div>
  );
}

async function EditCategory({ params }: { params: Params }) {
  await requireSection("categories");
  const { id } = await params;
  const [category, parents] = await Promise.all([
    id === "new" ? null : prisma.category.findUnique({ where: { id } }),
    prisma.category.findMany({ where: { parentId: null }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (id !== "new" && !category) notFound();

  return (
    <>
      <PageTitle title={category ? category.name : "Add a category"} />
      <GroupForm
        kind="category"
        parents={parents}
        group={{
          id: category?.id ?? "",
          name: category?.name ?? "",
          slug: category?.slug ?? "",
          description: category?.description ?? "",
          parentId: category?.parentId ?? "",
          imageUrl: category?.imageUrl ?? null,
          imageFocus: category?.imageFocus ?? null,
          isActive: category?.isActive ?? true,
        }}
      />
    </>
  );
}
