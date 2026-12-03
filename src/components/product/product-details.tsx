import { LineIcon } from "@/components/line-icon";
import { CollapsibleSection } from "@/components/ui/collapsible-section";
import type { ProductPromise } from "@/content/product-info";
import { cn } from "@/lib/cn";

const eyebrow = "text-xs font-semibold tracking-[0.18em] text-gold uppercase";
const panel = "border border-line bg-cream/[0.04]";

/** Key facts about the piece, in a small grid. Rows without a value are left out. */
export function ProductSpecs({ specs }: { specs: Array<{ label: string; value: string | null | undefined }> }) {
  const rows = specs.filter((spec): spec is { label: string; value: string } => Boolean(spec.value));
  if (rows.length === 0) return null;

  return (
    // The 1px gap over the line colour draws the dividers between cells.
    <dl
      className="mt-6 grid gap-px border border-line bg-line"
      style={{ gridTemplateColumns: `repeat(${Math.min(rows.length, 2)}, minmax(0, 1fr))` }}
    >
      {rows.map((spec) => (
        <div key={spec.label} className="bg-ground px-4 py-3">
          <dt className={eyebrow}>{spec.label}</dt>
          <dd className="mt-1 font-serif text-lg font-bold text-cream">{spec.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Service promises, each with an icon. */
export function ProductPromises({ items, className }: { items: ProductPromise[]; className?: string }) {
  return (
    <ul className={cn("mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-2", className)}>
      {items.map((item) => (
        <li key={item.title} className="flex gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/60 text-gold">
            <LineIcon slug={item.icon} className="size-5" />
          </span>
          <span>
            <span className="block text-[15px] font-semibold text-cream">{item.title}</span>
            <span className="mt-0.5 block text-sm leading-snug text-cream/80">{item.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Description, care and delivery, as sections that open and close. Description starts open. */
export function ProductInfo({ description, care, delivery }: { description: string; care: string[]; delivery: string[] }) {
  const sections = [
    { icon: "description", title: "Description", paragraphs: [description], open: true },
    { icon: "care", title: "Care", paragraphs: care, open: false },
    { icon: "delivery", title: "Delivery & Returns", paragraphs: delivery, open: false },
  ];

  return (
    <div className={`${panel} mt-8 divide-y divide-line`}>
      {sections.map((section) => (
        <CollapsibleSection key={section.title} icon={section.icon} title={section.title} open={section.open} className="px-5 py-3">
          <div className="pb-3">
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-base leading-relaxed text-cream first:mt-0">
                {paragraph}
              </p>
            ))}
          </div>
        </CollapsibleSection>
      ))}
    </div>
  );
}
