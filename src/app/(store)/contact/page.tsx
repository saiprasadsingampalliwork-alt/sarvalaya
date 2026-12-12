import type { Metadata } from "next";
import { Suspense } from "react";
import { FaqList } from "@/components/home/faq-list";
import { LineIcon } from "@/components/line-icon";
import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { contactPage } from "@/content/contact";
import { getCustomer } from "@/lib/account/session";
import { getHomeContent } from "@/lib/home-content";
import { addressLines, getSettings, telFromDisplay, whatsappNumber } from "@/lib/settings";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Call, WhatsApp or write to Sarvalaya, or visit our store in Visakhapatnam.",
};

export default function ContactPage() {
  return (
    <>
      <Container className="pt-14 pb-10 sm:pt-20 sm:pb-14">
        <SectionHeading as="h1" align="left" reveal eyebrow={contactPage.eyebrow} title={contactPage.title} subtitle={contactPage.intro} />
      </Container>

      <Container className="grid gap-10 pb-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 sm:pb-24">
        <WaysToReach />
        {/* The form shows at once; a signed-in customer's details fill in when they are known. */}
        <Suspense fallback={<ContactForm />}>
          <PrefilledForm />
        </Suspense>
      </Container>

      <QuickAnswers />
    </>
  );
}

async function PrefilledForm() {
  const customer = await getCustomer();
  return <ContactForm prefill={customer ? { name: customer.name, phone: customer.phone, email: customer.email } : undefined} />;
}

type Way = { icon: string; label: string; note?: string; lines: string[]; href?: string; action?: string; external?: boolean };

async function WaysToReach() {
  const { store } = await getSettings();
  const { ways } = contactPage;
  const mapsQuery = ["Sarvalaya", ...store.addressLines, store.city, store.pincode].filter(Boolean).join(", ");

  const candidates: (Way | null)[] = [
    store.phone ? { icon: "phone", label: ways.call.label, note: ways.call.note, lines: [store.phone], href: `tel:${telFromDisplay(store.phone)}` } : null,
    store.whatsapp
      ? { icon: "whatsapp", label: ways.whatsapp.label, note: ways.whatsapp.note, lines: [store.whatsapp], href: `https://wa.me/${whatsappNumber(store.whatsapp)}`, action: ways.whatsapp.action, external: true }
      : null,
    store.email ? { icon: "mail", label: ways.email.label, note: ways.email.note, lines: [store.email], href: `mailto:${store.email}` } : null,
    {
      icon: "location",
      label: ways.visit.label,
      lines: [...addressLines(store), ...(store.hours ? [store.hours] : [])],
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`,
      action: ways.visit.action,
      external: true,
    },
  ];
  const list = candidates.filter((way): way is Way => way !== null);

  return (
    <ul className="flex flex-col gap-4" aria-label="Ways to reach us">
      {list.map((way, index) => (
        <li key={way.label}>
          <Reveal delay={index * 90} className="flex gap-4 border border-line bg-cream/[0.04] px-5 py-5">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-gold/60 text-gold">
              <LineIcon slug={way.icon} className="size-5" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[13px] font-semibold tracking-[0.16em] text-gold uppercase">{way.label}</span>
              {way.href && !way.action ? (
                <a href={way.href} className="mt-1 font-serif text-2xl font-bold break-words text-cream underline-offset-4 hover:text-gold hover:underline">
                  {way.lines[0]}
                </a>
              ) : (
                way.lines.map((line, lineIndex) => (
                  <span key={line} className={lineIndex === 0 && way.icon !== "location" ? "mt-1 font-serif text-2xl font-bold text-cream" : "mt-1 text-base leading-relaxed text-cream"}>
                    {line}
                  </span>
                ))
              )}
              {way.note ? <span className="mt-1 text-sm text-cream/70">{way.note}</span> : null}
              {way.href && way.action ? (
                <a
                  href={way.href}
                  target={way.external ? "_blank" : undefined}
                  rel={way.external ? "noreferrer" : undefined}
                  className="mt-3 inline-flex min-h-11 items-center gap-2 self-start font-semibold text-gold underline underline-offset-4 hover:text-cream"
                >
                  {way.action}
                  {way.external ? <span className="sr-only"> (opens in a new tab)</span> : null}
                  <span aria-hidden="true">→</span>
                </a>
              ) : null}
            </span>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}

/** The same questions as the home page's "Questions, Answered", so staff edit them in one place. */
async function QuickAnswers() {
  const content = await getHomeContent();
  const faqs = (content.faq?.items ?? []).filter((item) => item.question && item.answer).map((item) => ({ question: item.question, answer: item.answer }));
  if (faqs.length === 0) return null;
  return (
    <section className="border-y border-line bg-band py-16 sm:py-20" aria-labelledby="contact-faq-title">
      <Container>
        <SectionHeading reveal id="contact-faq-title" title={contactPage.faqTitle} />
        <FaqList faqs={faqs} />
      </Container>
    </section>
  );
}
