import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { PageTitle } from "../../../ui";
import { SlideForm } from "./slide-form";

export const metadata: Metadata = { title: "Hero slide" };

type Params = Promise<{ id: string }>;

export default function SlidePage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/homepage" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Homepage
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the slide" />}>
        <EditSlide params={params} />
      </Suspense>
    </div>
  );
}

async function EditSlide({ params }: { params: Params }) {
  await requireSection("homepage");
  const { id } = await params;
  const slide = id === "new" ? null : await prisma.heroSlide.findUnique({ where: { id } });
  if (id !== "new" && !slide) notFound();

  return (
    <>
      <PageTitle title={slide ? "Edit slide" : "New slide"} text="The preview on the right shows roughly how it looks on the home page." />
      <SlideForm
        slide={{
          id: slide?.id ?? "",
          eyebrow: slide?.eyebrow ?? "",
          title: slide?.title ?? "",
          accent: slide?.accent ?? "",
          text: slide?.text ?? "",
          imageUrl: slide?.imageUrl ?? null,
          imageAlt: slide?.imageAlt ?? "",
          imageFocus: slide?.imageFocus ?? null,
          primaryLabel: slide?.primaryLabel ?? "",
          primaryHref: slide?.primaryHref ?? "",
          secondaryLabel: slide?.secondaryLabel ?? "",
          secondaryHref: slide?.secondaryHref ?? "",
          isActive: slide?.isActive ?? true,
        }}
      />
    </>
  );
}
