"use client";

import { useEditorGuard } from "../../editor-guard";
import { useActionState, type ReactNode } from "react";
import { deleteProduct, saveProduct, type ProductActionState } from "../actions";
import type { SizeRow } from "@/lib/admin/product-input";
import { SizesEditor } from "./sizes-editor";
import { ConfirmButton, MultiPhotoInput } from "../../form-bits";
import { photoGuides } from "@/lib/photo-guides";
import { Icon } from "../../icons";
import { Field, Panel, inputClass, primaryButtonClass } from "../../ui";

type Values = {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  deity: string;
  material: string;
  badge: string;
  sizes: SizeRow[];
  isActive: boolean;
  festivalIds: string[];
};

export function ProductForm({
  product,
  categories,
  badges,
  festivals,
  canDelete,
}: {
  product: Values;
  categories: { id: string; label: string }[];
  badges: string[];
  festivals: { id: string; name: string }[];
  canDelete: boolean;
}) {
  const [state, action, pending] = useActionState<ProductActionState | null, FormData>(saveProduct, null);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });
  const creating = !product.id;
  const error = (field: keyof Values) => state?.errors?.[field];
  // After a failed save React resets the form to its defaults, so the defaults are what was typed.
  const typed = state && !state.ok ? state.values : undefined;
  const value = (field: Exclude<keyof Values, "isActive" | "id" | "festivalIds" | "sizes">) => typed?.[field] ?? product[field];


  const errorText = (field: keyof Values): ReactNode =>
    error(field) ? (
      <p id={`${field}-error`} className="text-sm text-saffron">
        {error(field)}
      </p>
    ) : null;
  const described = (field: keyof Values) => (error(field) ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {});

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-6">
      <input type="hidden" name="id" value={product.id} />

      <Panel title="Details">
        <div className="flex flex-col gap-5">
          <Field label="Name" htmlFor="name">
            <input id="name" name="name" defaultValue={value("name")} required maxLength={120} className={inputClass} {...described("name")} />
            {errorText("name")}
          </Field>
          <Field label="Description" htmlFor="description" hint="Shown on the product page.">
            <textarea id="description" name="description" defaultValue={value("description")} rows={5} maxLength={4000} className={`${inputClass} py-2`} {...described("description")} />
            {errorText("description")}
          </Field>
          <Field label="Category" htmlFor="categoryId">
            <select id="categoryId" name="categoryId" defaultValue={value("categoryId")} className={inputClass} {...described("categoryId")}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
            {errorText("categoryId")}
          </Field>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Deity" htmlFor="deity">
              <input id="deity" name="deity" defaultValue={value("deity")} maxLength={60} className={inputClass} />
            </Field>
            <Field label="Material" htmlFor="material">
              <input id="material" name="material" defaultValue={value("material")} maxLength={60} placeholder="e.g. Brass" className={inputClass} />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel title="Sizes, prices and stock">
        {/* Its rows are its own state, so a failed save keeps what was typed. It starts afresh
            when the saved sizes change, to pick up the ids of sizes just added. */}
        <SizesEditor key={JSON.stringify(product.sizes)} initial={product.sizes} errors={state?.errors} />
      </Panel>

      <Panel title="Shop card">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Badge (optional)" htmlFor="badge" hint="A short label on the product card.">
            <input id="badge" name="badge" list="badge-options" defaultValue={value("badge")} maxLength={30} className={inputClass} />
            <datalist id="badge-options">
              {badges.map((badge) => (
                <option key={badge} value={badge} />
              ))}
            </datalist>
          </Field>
          <label className="flex min-h-11 items-center gap-3 self-end text-sm text-cream">
            <input type="checkbox" name="isActive" defaultChecked={typed ? typed.isActive === "on" : product.isActive} className="size-5 accent-[var(--gold)]" />
            Show this piece in the shop
          </label>
        </div>
      </Panel>

      {festivals.length > 0 ? (
        <Panel title="Festivals">
          <fieldset>
            <legend className="mb-3 text-sm text-cream/75">Also show this piece under these festivals:</legend>
            <div className="flex flex-wrap gap-2">
              {festivals.map((festival) => (
                <label key={festival.id} className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line px-3.5 text-sm text-cream has-[:checked]:border-gold has-[:checked]:bg-gold/15">
                  <input type="checkbox" name="festivals" value={festival.id} defaultChecked={product.festivalIds.includes(festival.id)} className="size-4 accent-[var(--gold)]" />
                  {festival.name}
                </label>
              ))}
            </div>
          </fieldset>
        </Panel>
      ) : null}

      {creating ? (
        <Panel title="Photos">
          <div className="flex flex-col items-center gap-2 rounded-[4px] border border-dashed border-line px-4 py-6 text-center text-sm text-cream/80">
            <Icon name="image" className="size-7 text-gold" />
            <label htmlFor="photos">Choose photos (you can pick several)</label>
            <span className="text-xs text-cream/60">JPG, PNG or WebP, up to 4 MB each. The first is the main photo; you can reorder them after saving.</span>
            <MultiPhotoInput guide={photoGuides.product} className="mt-2 w-full items-center text-left" />
          </div>
          {state?.errors?.photos ? <p className="mt-2 text-sm text-saffron">{state.errors.photos}</p> : null}
        </Panel>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={primaryButtonClass}>
          {pending ? "Saving…" : creating ? "Add product" : "Save changes"}
        </button>
        {state ? (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-cream/80" : "text-sm text-saffron"}>
            {state.message}
          </p>
        ) : null}
        {!creating ? (
          <span className="ml-auto">
            {canDelete ? (
              <ConfirmButton label="Delete product" confirmLabel="Delete" question="Delete this piece for good?" onConfirm={() => deleteProduct(product.id)} />
            ) : (
              <span className="text-xs text-cream/60">In past orders, so it can be hidden but not deleted.</span>
            )}
          </span>
        ) : null}
      </div>
    </form>
  );
}
