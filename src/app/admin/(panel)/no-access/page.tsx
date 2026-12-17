import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { allowedSections } from "@/lib/admin/sections";
import { requireStaff } from "@/lib/admin/session";
import { PageTitle, Panel } from "../ui";

export const metadata: Metadata = { title: "No access" };

/** Where someone lands when they open a section the owner hasn't given them. */
export default function NoAccessPage() {
  return (
    <div className="flex flex-col gap-6">
      {/* TODO_CONFIRM: wording */}
      <PageTitle title="You don't have access to this section" text="Ask the shop's owner if you need it. They can change what you can use on the Staff page." />
      <Suspense fallback={<LogoLoader label="Loading" />}>
        <YourSections />
      </Suspense>
    </div>
  );
}

async function YourSections() {
  const staff = await requireStaff();
  const sections = allowedSections(staff);
  return (
    <Panel title="Sections you can use">
      {sections.length ? (
        <ul className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <li key={section.key}>
              <Link href={section.href} className="inline-flex min-h-10 items-center rounded-[4px] border border-line px-3 text-sm text-cream hover:border-gold hover:text-gold">
                {section.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-cream/75">None yet. The owner hasn’t given you any sections.</p>
      )}
    </Panel>
  );
}
