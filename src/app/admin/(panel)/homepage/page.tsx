import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { scheduleText } from "@/lib/admin/schedule";
import { readSettings, sectionName } from "@/lib/settings";
import { Icon } from "../icons";
import { PageTitle, Panel } from "../ui";
import { AnnouncementForm, SectionsForm, SlideList } from "./homepage-forms";

export const metadata: Metadata = { title: "Homepage" };

type SearchParams = Promise<{ saved?: string }>;

export default function HomepageEditor({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Homepage"
        text="What customers see first: the hero slides, the announcement bar, and each section: whether it shows, where, what it says and which products it shows."
        actions={
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 text-sm text-gold underline underline-offset-4">
            <Icon name="external" className="size-4" />
            Open the home page
          </Link>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading the homepage editor" />}>
        <Editor searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Editor({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("homepage");
  const saved = (await searchParams).saved;
  const now = new Date();
  const [settings, slides] = await Promise.all([readSettings(), prisma.heroSlide.findMany({ orderBy: [{ sortOrder: "asc" }, { updatedAt: "asc" }] })]);

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-6">
        <Panel title="Hero slides" className="rounded-[6px]">
          {saved === "slide" ? (
            <p role="status" className="mb-3 border-l-2 border-gold pl-3 text-sm text-cream">
              Slide saved. The home page shows it now.
            </p>
          ) : null}
          <SlideList
            slides={slides.map((slide) => ({
              id: slide.id,
              title: slide.title,
              accent: slide.accent,
              eyebrow: slide.eyebrow,
              imageUrl: slide.imageUrl,
              imageAlt: slide.imageAlt,
              isActive: slide.isActive,
            }))}
          />
        </Panel>
        <Panel title="Sections" className="rounded-[6px]">
          <SectionsForm
            sections={settings.home.sections.map((section) => ({
              id: section.id,
              name: sectionName(section),
              visible: section.visible,
              isCopy: section.id !== section.type,
              schedule: scheduleText(section, now),
            }))}
            showSampleReviews={settings.home.showSampleReviews}
          />
        </Panel>
      </div>
      <div className="flex flex-col gap-6">
        <Panel title="Announcement bar" className="rounded-[6px]">
          <AnnouncementForm {...settings.announcement} />
        </Panel>
      </div>
    </div>
  );
}
