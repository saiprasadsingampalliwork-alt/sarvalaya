import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeSectionView } from "@/components/home/home-section";
import { readSectionDraft } from "@/lib/admin/section-draft";
import { requireSection } from "@/lib/admin/session";
import { readHomeContent } from "@/lib/home-content";
import { cleanSection } from "@/lib/home-sections";
import { readSettings } from "@/lib/settings";
import { HeightReporter } from "./height-reporter";

export const metadata: Metadata = { title: "Section preview" };

type SearchParams = Promise<{ id?: string }>;

/**
 * One home page section on its own, for the live preview in the section editor (shown in a
 * frame). It draws the staff member's unsaved changes when there are any, else what is saved.
 */
export default function SectionPreviewPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main>
      {/* Measured by HeightReporter; on its own (not stretched to the frame) so it can shrink. */}
      <div id="preview-root">
        <Suspense fallback={<p className="p-6 text-center text-sm text-cream/70">Loading the preview…</p>}>
          <Preview searchParams={searchParams} />
        </Suspense>
      </div>
      <HeightReporter />
    </main>
  );
}

async function Preview({ searchParams }: { searchParams: SearchParams }) {
  const staff = await requireSection("homepage");
  const { id } = await searchParams;
  const { home } = await readSettings();
  const section = home.sections.find((entry) => entry.id === id);
  if (!section) return <p className="p-6 text-center text-sm text-cream/70">This section no longer exists.</p>;

  const draft = await readSectionDraft(staff.id, section.id);
  const content = draft ? cleanSection(section.type, draft.content) : (await readHomeContent(home.sections))[section.id];
  return <HomeSectionView section={section} content={content} />;
}
