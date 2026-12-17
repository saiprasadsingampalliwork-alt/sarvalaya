"use client";

import { useEditorGuard } from "../../../editor-guard";
import { useActionState, useState } from "react";
import { FieldError, FormMessage, PhotoField, SubmitButton, SwitchField } from "../../../form-bits";
import { photoGuides } from "@/lib/photo-guides";
import { Field, Panel, inputClass } from "../../../ui";
import { saveSlide, type FormState } from "../../actions";

type Slide = {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  text: string;
  imageUrl: string | null;
  imageAlt: string;
  imageFocus: string | null;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  isActive: boolean;
};

type TextField = Exclude<keyof Slide, "id" | "imageUrl" | "imageFocus" | "isActive">;

export function SlideForm({ slide }: { slide: Slide }) {
  const [state, action] = useActionState<FormState | null, FormData>(saveSlide, null);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });
  // Shown in the live preview; after a failed save the form keeps what was typed.
  const typed = state && !state.ok ? state.values : undefined;
  const initial = (field: TextField) => typed?.[field] ?? slide[field];
  const [live, setLive] = useState(() => ({ eyebrow: initial("eyebrow"), title: initial("title"), accent: initial("accent"), text: initial("text"), primaryLabel: initial("primaryLabel"), secondaryLabel: initial("secondaryLabel") }));
  const error = (field: string) => state?.errors?.[field];

  const input = (field: TextField, label: string, options: { hint?: string; placeholder?: string; max?: number; area?: boolean } = {}) => (
    <Field label={label} htmlFor={field} hint={options.hint}>
      {options.area ? (
        <textarea
          id={field}
          name={field}
          rows={4}
          maxLength={options.max}
          defaultValue={initial(field)}
          onChange={(event) => setLive((value) => ({ ...value, [field]: event.target.value }))}
          aria-invalid={error(field) ? true : undefined}
          aria-describedby={error(field) ? `${field}-error` : undefined}
          className={`${inputClass} py-2`}
        />
      ) : (
        <input
          id={field}
          name={field}
          maxLength={options.max}
          placeholder={options.placeholder}
          defaultValue={initial(field)}
          onChange={(event) => setLive((value) => ({ ...value, [field]: event.target.value }))}
          aria-invalid={error(field) ? true : undefined}
          aria-describedby={error(field) ? `${field}-error` : undefined}
          className={inputClass}
        />
      )}
      <FieldError id={`${field}-error`} message={error(field)} />
    </Field>
  );

  return (
    <form ref={formRef} action={action} className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <input type="hidden" name="id" value={slide.id} />
      <div className="flex flex-col gap-6">
        <Panel title="Words" className="rounded-[6px]">
          <div className="flex flex-col gap-5">
            {input("eyebrow", "Small line above the title", { placeholder: "e.g. FOR THE HOME MANDIR", max: 60 })}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {input("title", "Title", { placeholder: "e.g. Lord", max: 60 })}
              {input("accent", "Highlighted words (gold)", { placeholder: "e.g. Venkateswara", max: 40 })}
            </div>
            {input("text", "Text under the title", { max: 500, area: true, hint: "On phones only the first four lines show." })}
          </div>
        </Panel>
        <Panel title="Buttons" className="rounded-[6px]">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {input("primaryLabel", "Main button", { placeholder: "e.g. Shop Venkateswara", max: 40 })}
            {input("primaryHref", "Main button link", { placeholder: "/shop?deity=Venkateswara" })}
            {input("secondaryLabel", "Second button (optional)", { placeholder: "e.g. Pooja Essentials", max: 40 })}
            {input("secondaryHref", "Second button link", { placeholder: "/shop?category=pooja-essentials" })}
          </div>
        </Panel>
      </div>
      <div className="flex flex-col gap-6 xl:sticky xl:top-6">
        <Panel title="Photo" className="rounded-[6px]">
          <div className="flex flex-col gap-5">
            <PhotoField current={slide.imageUrl} label="Slide photo" guide={photoGuides.hero} error={error("photo")} required focusName="imageFocus" focus={slide.imageFocus} />
            {input("imageAlt", "Describe the photo", { max: 200, hint: "Read aloud to people who can’t see it, e.g. “Brass Ganesha idol beside a lit diya”." })}
            <SwitchField name="isActive" label="Show this slide on the home page" defaultChecked={typed ? typed.isActive === "on" : slide.isActive} />
          </div>
        </Panel>
        <Panel title="Preview" className="rounded-[6px]">
          <div className="relative overflow-hidden rounded-[4px] bg-ground p-5">
            <p className="text-[0.6rem] tracking-[0.25em] text-gold uppercase">{live.eyebrow || "Small line"}</p>
            <p className="mt-2 font-serif text-3xl leading-none font-bold text-cream">
              {live.title || "Title"} <span className="text-gold">{live.accent}</span>
            </p>
            <p className="mt-3 line-clamp-3 max-w-[70%] text-xs text-cream/85">{live.text || "Text under the title"}</p>
            <div className="mt-4 flex gap-2 text-[0.65rem]">
              <span className="bg-saffron px-2.5 py-1.5 font-semibold text-on-saffron">{live.primaryLabel || "Main button"}</span>
              {live.secondaryLabel ? <span className="border border-gold px-2.5 py-1.5 text-gold">{live.secondaryLabel}</span> : null}
            </div>
          </div>
        </Panel>
        <FormMessage state={state} />
        <SubmitButton className="self-start">{slide.id ? "Save slide" : "Add slide"}</SubmitButton>
      </div>
    </form>
  );
}
