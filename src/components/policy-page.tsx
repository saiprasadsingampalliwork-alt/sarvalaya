import type { ReactNode } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { legal } from "@/config/legal";
import { policyLinks } from "@/content/policies";
import { cn } from "@/lib/cn";

export type PolicySection = { title: string; body: ReactNode[] };

const updated = new Date(`${legal.updated}T00:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

/**
 * The layout every policy page shares: title, last-updated date, a short intro, then numbered
 * sections, with links to the other policies at the end.
 */
export function PolicyPage({ title, intro, sections, current }: { title: string; intro: ReactNode; sections: PolicySection[]; current: string }) {
  return (
    <Container className="pt-14 pb-20 sm:pt-20 sm:pb-24">
      <div className="mx-auto max-w-3xl">
        <SectionHeading as="h1" align="left" eyebrow="Policies" title={title} />
        <p className="mt-2 text-sm text-cream/65">Last updated {updated}</p>
        <div className="mt-6 text-lg leading-relaxed text-cream/90">{intro}</div>

        <nav aria-label="On this page" className="mt-8 rounded-[4px] border border-line bg-band/40 p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">On this page</p>
          <ol className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
            {sections.map((section, index) => (
              <li key={section.title}>
                <a href={`#section-${index + 1}`} className="inline-flex min-h-9 items-center text-cream/85 hover:text-gold">
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 flex flex-col gap-10">
          {sections.map((section, index) => (
            <section key={section.title} id={`section-${index + 1}`} className="scroll-mt-28">
              <h2 className="font-serif text-2xl font-bold text-cream sm:text-[1.7rem]">
                <span className="text-gold">{index + 1}.</span> {section.title}
              </h2>
              <div className="mt-3 flex flex-col gap-3 leading-relaxed text-cream/85 [&_a]:text-gold [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-cream">
                {section.body.map((part, partIndex) => (
                  <div key={partIndex}>{part}</div>
                ))}
              </div>
            </section>
          ))}
        </div>

        <nav aria-label="Other policies" className="mt-14 border-t border-line pt-6">
          <p className="text-sm text-cream/65">Other policies</p>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            {policyLinks
              .filter((link) => link.href !== current)
              .map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={cn("inline-flex min-h-10 items-center text-gold underline underline-offset-4")}>
                    {link.label}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </div>
    </Container>
  );
}
