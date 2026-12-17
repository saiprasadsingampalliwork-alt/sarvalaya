import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { Icon } from "../icons";
import { EmptyState, PageTitle, primaryButtonClass } from "../ui";
import { GroupItem, type GroupRow } from "../categories/group-ui";

export const metadata: Metadata = { title: "Festivals" };

type SearchParams = Promise<{ saved?: string }>;

export default function FestivalsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Festivals"
        text="Festivals are tags: a piece keeps its category and can also appear under several festivals. Tag pieces on each product’s page. The order here is the order on the Festivals page."
        actions={
          <Link href="/admin/festivals/new" className={primaryButtonClass}>
            <Icon name="plus" className="mr-1.5 size-4" />
            Add a festival
          </Link>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading festivals" />}>
        <FestivalList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function FestivalList({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("festivals");
  const saved = (await searchParams).saved === "1";
  const festivals = await prisma.festival.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, slug: true, imageUrl: true, isActive: true, _count: { select: { products: true } } },
  });
  const tree: GroupRow[] = festivals.map((festival) => ({
    id: festival.id,
    name: festival.name,
    slug: festival.slug,
    imageUrl: festival.imageUrl,
    isActive: festival.isActive,
    products: festival._count.products,
  }));

  return (
    <>
      {saved ? (
        <p role="status" className="border-l-2 border-gold pl-3 text-sm text-cream">
          Saved. The shop shows the change now.
        </p>
      ) : null}
      {tree.length === 0 ? (
        <EmptyState>No festivals yet.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {tree.map((top, index) => (
            <GroupItem key={top.id} kind="festival" row={top} index={index} count={tree.length} />
          ))}
        </ul>
      )}
    </>
  );
}
