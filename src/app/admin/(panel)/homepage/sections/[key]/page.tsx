import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { scheduleText, toShopInput } from "@/lib/admin/schedule";
import { requireSection } from "@/lib/admin/session";
import { readHomeContent } from "@/lib/home-content";
import { defaultHomeContent, sectionSpecs } from "@/lib/home-sections";
import { prisma } from "@/lib/prisma";
import { homeSectionLabels, readSettings, sectionName } from "@/lib/settings";
import { Icon } from "../../../icons";
import { PageTitle } from "../../../ui";
import { SectionEditor, type CategoryOption } from "./section-editor";

export const metadata: Metadata = { title: "Homepage section" };

type Params = Promise<{ key: string }>;
type SearchParams = Promise<{ copied?: string }>;

export default function SectionPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/homepage" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Homepage
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the section" />}>
        <EditSection params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function EditSection({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  await requireSection("homepage");
  const [{ key: id }, { copied }] = await Promise.all([params, searchParams]);
  const { home } = await readSettings();
  const instance = home.sections.find((section) => section.id === id);
  if (!instance) notFound();
  const spec = sectionSpecs[instance.type];
  const isOriginal = instance.id === instance.type;

  const [content, products, categories] = await Promise.all([
    readHomeContent(home.sections),
    spec.products
      ? prisma.product.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true, category: { select: { name: true } }, images: { orderBy: [{ variantId: { sort: "asc", nulls: "first" } }, { sortOrder: "asc" }], take: 1, select: { url: true } } },
        })
      : [],
    spec.products
      ? prisma.category.findMany({
          where: { parentId: null },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
          select: { slug: true, name: true, isActive: true, children: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { slug: true, name: true, isActive: true } } },
        })
      : [],
  ]);

  const hidden = (active: boolean) => (active ? "" : " (hidden)");
  const categoryOptions: CategoryOption[] = categories.flatMap((top) => [
    { slug: top.slug, name: top.name + hidden(top.isActive), parent: null },
    ...top.children.map((child) => ({ slug: child.slug, name: child.name + hidden(child.isActive), parent: top.slug })),
  ]);
  const status = [instance.visible ? null : "Switched off in Homepage › Sections", scheduleText(instance, new Date())].filter(Boolean).join(" · ");

  return (
    <>
      <PageTitle
        title={sectionName(instance)}
        text={
          <>
            {isOriginal ? "Changes show on the home page as soon as you save." : `A copy of “${homeSectionLabels[instance.type]}”. Changes show on the home page as soon as you save.`}
            {status ? <span className="mt-1 block text-gold">{status}</span> : null}
          </>
        }
        actions={
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 text-sm text-gold underline underline-offset-4">
            <Icon name="external" className="size-4" />
            Open the home page
          </Link>
        }
      />
      {copied ? (
        <p role="status" className="border-l-2 border-gold pl-3 text-sm text-cream">
          Copy made. It starts switched off: change it here, then tick “Show this section on the home page” below and save.
        </p>
      ) : null}
      <SectionEditor
        key={instance.id}
        sectionId={instance.id}
        isOriginal={isOriginal}
        spec={spec}
        content={content[instance.id]}
        defaults={defaultHomeContent[instance.type]}
        settings={{
          name: instance.name,
          visible: instance.visible,
          showFrom: toShopInput(instance.showFrom),
          showUntil: toShopInput(instance.showUntil),
        }}
        products={products.map((product) => ({ id: product.id, name: product.name, imageUrl: product.images[0]?.url ?? null, category: product.category.name }))}
        categories={categoryOptions}
      />
    </>
  );
}
