"use client";

import { useEditorGuard } from "../editor-guard";
import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { FormMessage, MoveButtons, SubmitButton, SwitchField, ConfirmButton } from "../form-bits";
import { Icon } from "../icons";
import { Field, inputClass, outlineButtonClass } from "../ui";
import { deleteSection, deleteSlide, duplicateSection, moveSlide, saveAnnouncement, saveSections, setSlideActive, type FormState } from "./actions";
import { useBusy } from "@/lib/use-busy";

// ---------------------------------------------------------------------------------------------

export function AnnouncementForm({ enabled, text, href }: { enabled: boolean; text: string; href: string | null }) {
  const [state, action] = useActionState<FormState | null, FormData>(saveAnnouncement, null);
  const [preview, setPreview] = useState(text);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <p className="rounded-[3px] bg-gold px-4 py-2.5 text-center text-sm font-medium tracking-[0.08em] text-ground" aria-hidden="true">
        {preview || "Your announcement"}
      </p>
      <SwitchField name="enabled" label="Show the bar above the shop’s header" defaultChecked={enabled} />
      <Field label="Announcement" htmlFor="announcement-text" hint="One short line, e.g. an offer or festival timing.">
        <input id="announcement-text" name="text" defaultValue={text} maxLength={160} onChange={(event) => setPreview(event.target.value)} className={inputClass} />
      </Field>
      <Field label="Link (optional)" htmlFor="announcement-href" hint="Where it goes when tapped, e.g. /festivals or /shop?category=god-idols.">
        <input id="announcement-href" name="href" defaultValue={href ?? ""} placeholder="/shop" className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="self-start">Save announcement</SubmitButton>
    </form>
  );
}

// ---------------------------------------------------------------------------------------------

export type SlideRow = { id: string; title: string; accent: string; eyebrow: string; imageUrl: string; imageAlt: string; isActive: boolean };

export function SlideList({ slides }: { slides: SlideRow[] }) {
  const { pending, busy, run } = useBusy();
  const [message, setMessage] = useState<FormState | null>(null);

  return (
    <div className="flex flex-col gap-3">
      <FormMessage state={message} />
      <ol className={cn("flex flex-col gap-2.5", pending && "opacity-70")}>
        {slides.map((slide, index) => (
          <li key={slide.id} className={cn("flex flex-col gap-3 rounded-[4px] border border-line bg-ground/40 p-2.5 sm:flex-row", !slide.isActive && "opacity-60")}>
            <span className="relative aspect-[16/9] w-full shrink-0 self-start overflow-hidden rounded-[3px] bg-paper sm:w-40">
              <Image src={slide.imageUrl} alt={slide.imageAlt} fill sizes="(max-width: 640px) 100vw, 160px" className="object-cover" />
              <span className="absolute top-1 left-1 flex size-5 items-center justify-center rounded-full bg-ground/85 text-xs text-cream">{index + 1}</span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="min-w-0">
                <span className="block truncate text-xs tracking-[0.15em] text-gold uppercase">{slide.eyebrow}</span>
                <span className="block font-serif text-lg leading-tight font-bold text-cream">
                  {slide.title} <span className="text-gold">{slide.accent}</span>
                </span>
                <span className="text-xs text-cream/60">{slide.isActive ? "Showing" : "Switched off"}</span>
              </span>
              <span className="flex w-full flex-wrap items-center gap-2">
                <MoveButtons
                  first={index === 0}
                  last={index === slides.length - 1}
                  label={`slide ${index + 1}`}
                  disabled={pending}
                  busy={busy === `${slide.id}:up` ? "up" : busy === `${slide.id}:down` ? "down" : null}
                  onMove={(direction) => run(`${slide.id}:${direction}`, () => moveSlide(slide.id, direction))}
                />
                <button
                  type="button"
                  disabled={pending}
                  aria-busy={busy === `${slide.id}:active` || undefined}
                  onClick={() => run(`${slide.id}:active`, async () => setMessage(await setSlideActive(slide.id, !slide.isActive)))}
                  className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-line px-3 text-sm whitespace-nowrap text-cream/85 hover:border-gold max-sm:flex-auto"
                >
                  {slide.isActive ? "Switch off" : "Switch on"}
                </button>
                <Link href={`/admin/homepage/slides/${slide.id}`} className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-gold px-3 text-sm whitespace-nowrap text-gold hover:bg-gold hover:text-ground max-sm:flex-auto">
                  Edit
                </Link>
                <ConfirmButton compact label="Delete" confirmLabel="Delete" question="Delete this slide?" onConfirm={async () => setMessage(await deleteSlide(slide.id))} />
              </span>
            </span>
          </li>
        ))}
      </ol>
      <Link href="/admin/homepage/slides/new" className={cn(outlineButtonClass, "self-start")}>
        <Icon name="plus" className="size-4" />
        Add a slide
      </Link>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------

export type SectionRow = { id: string; name: string; visible: boolean; isCopy: boolean; schedule: string | null };

export function SectionsForm({ sections, showSampleReviews }: { sections: SectionRow[]; showSampleReviews: boolean }) {
  const [state, action] = useActionState<FormState | null, FormData>(saveSections, null);
  const [order, setOrder] = useState(sections);
  const { pending, busy, run } = useBusy();
  const [message, setMessage] = useState<FormState | null>(null);
  // Start afresh when sections are added or deleted.
  const [seen, setSeen] = useState(sections);
  if (seen !== sections && seen.map((row) => row.id).join() !== sections.map((row) => row.id).join()) {
    setSeen(sections);
    setOrder(sections);
  }

  const move = (index: number, direction: "up" | "down") => {
    const next = [...order];
    const swap = direction === "up" ? index - 1 : index + 1;
    [next[index], next[swap]] = [next[swap], next[index]];
    setOrder(next);
  };

  // Reordering doesn't type anything, so compare the order with the saved one.
  const savedOrder = sections.map((section) => section.id).join();
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null, dirty: order.map((section) => section.id).join() !== savedOrder && !state?.ok });

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <input type="hidden" name="order" value={order.map((section) => section.id).join(",")} />
      <p className="text-sm text-cream/75">
        The hero slides always come first. Untick a section to hide it and use the arrows to change the order. Edit changes what a section says, which products it shows, its look and when it shows; Duplicate makes a copy to change, e.g. for a festival.
      </p>
      <FormMessage state={message} />
      <ol className={cn("flex flex-col divide-y divide-line rounded-[4px] border border-line", pending && "opacity-70")}>
        <li className="flex items-center gap-3 px-3 py-2.5 text-sm text-cream/60">
          <span className="w-5 text-center">1</span>
          <span className="flex-1">Hero slides</span>
          <span className="text-xs">Always first</span>
        </li>
        {order.map((section, index) => (
          <li key={section.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
            <span className="w-5 text-center text-sm text-cream/50">{index + 2}</span>
            <label className="flex min-h-9 min-w-40 flex-1 cursor-pointer items-center gap-3 text-sm text-cream">
              <input type="checkbox" name="visible" value={section.id} defaultChecked={section.visible} className="size-4.5 shrink-0 accent-[var(--gold)]" />
              <span className="min-w-0">
                <span className="block">{section.name}</span>
                {section.isCopy || section.schedule ? (
                  <span className="block text-xs text-cream/60">{[section.isCopy ? "Copy" : null, section.schedule].filter(Boolean).join(" · ")}</span>
                ) : null}
              </span>
            </label>
            <span className="flex flex-wrap items-center gap-1.5">
              <Link href={`/admin/homepage/sections/${section.id}`} className="inline-flex min-h-9 items-center rounded-[3px] border border-gold px-3 text-sm text-gold hover:bg-gold hover:text-ground" aria-label={`Edit ${section.name}`}>
                Edit
              </Link>
              <button
                type="button"
                disabled={pending}
                aria-busy={busy === section.id || undefined}
                onClick={() => run(section.id, () => duplicateSection(section.id))}
                className="inline-flex min-h-9 items-center rounded-[3px] border border-line px-3 text-sm text-cream/85 hover:border-gold"
                aria-label={`Duplicate ${section.name}`}
              >
                Duplicate
              </button>
              {section.isCopy ? (
                <ConfirmButton label="Delete" confirmLabel="Delete" question="Delete this copy?" onConfirm={async () => setMessage(await deleteSection(section.id))} />
              ) : null}
              <MoveButtons first={index === 0} last={index === order.length - 1} label={section.name} onMove={(direction) => move(index, direction)} />
            </span>
          </li>
        ))}
      </ol>
      <SwitchField
        name="showSampleReviews"
        label="Show sample reviews on product pages"
        hint="Placeholder reviews, marked as samples, until real customer reviews come in. Switch off before launch."
        defaultChecked={showSampleReviews}
      />
      <FormMessage state={state} />
      <SubmitButton className="self-start">Save layout</SubmitButton>
    </form>
  );
}

