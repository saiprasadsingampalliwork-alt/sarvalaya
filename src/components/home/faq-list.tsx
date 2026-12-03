import { Reveal } from "@/components/motion/reveal";
import { CollapsibleSection } from "@/components/ui/collapsible-section";

type Faq = { question: string; answer: string };

/** Questions, Answered as one centred open/close list, styled like the shop filters. The first starts open. */
export function FaqList({ faqs }: { faqs: readonly Faq[] }) {
  return (
    <div className="mx-auto mt-11 max-w-3xl divide-y divide-line border border-line bg-cream/[0.04]">
      {faqs.map((item, index) => (
        <Reveal key={item.question} delay={index * 80} variant="left">
          <CollapsibleSection title={item.question} open={index === 0} className="px-5 py-3 sm:px-7">
            <p className="pb-3 text-base leading-relaxed text-cream">{item.answer}</p>
          </CollapsibleSection>
        </Reveal>
      ))}
    </div>
  );
}
