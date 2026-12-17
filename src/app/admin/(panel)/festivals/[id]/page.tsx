import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { GroupForm } from "../../categories/group-ui";
import { PageTitle } from "../../ui";

export const metadata: Metadata = { title: "Festival" };

type Params = Promise<{ id: string }>;

export default function FestivalPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/festivals" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Festivals
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the festival" />}>
        <EditFestival params={params} />
      </Suspense>
    </div>
  );
}

async function EditFestival({ params }: { params: Params }) {
  await requireSection("festivals");
  const { id } = await params;
  const festival = id === "new" ? null : await prisma.festival.findUnique({ where: { id } });
  if (id !== "new" && !festival) notFound();

  return (
    <>
      <PageTitle title={festival ? festival.name : "Add a festival"} />
      <GroupForm
        kind="festival"
        group={{
          id: festival?.id ?? "",
          name: festival?.name ?? "",
          slug: festival?.slug ?? "",
          description: festival?.description ?? "",
          parentId: "",
          imageUrl: festival?.imageUrl ?? null,
          imageFocus: festival?.imageFocus ?? null,
          isActive: festival?.isActive ?? true,
        }}
      />
    </>
  );
}
