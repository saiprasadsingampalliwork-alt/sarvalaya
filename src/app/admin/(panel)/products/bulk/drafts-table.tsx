"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { focusStyle } from "@/lib/photo-guides";
import { useEditorGuard } from "../../editor-guard";
import { useBusy } from "@/lib/use-busy";
import { ConfirmButton, FormMessage } from "../../form-bits";
import { inputClass, outlineButtonClass, primaryButtonClass } from "../../ui";
import { deleteDrafts, saveDrafts, type DraftRowInput, type DraftsResult } from "./actions";
import type { CategoryOption } from "./bulk-add";

export type Draft = {
  id: string;
  name: string;
  categoryId: string;
  description: string;
  deity: string;
  material: string;
  image: { url: string; focus: string | null } | null;
  photoCount: number;
  sizes: { label: string; price: string; mrp: string; stock: string }[];
};

type Row = DraftRowInput & { single: boolean };

const toRow = (draft: Draft): Row => {
  const single = draft.sizes.length === 1;
  return {
    id: draft.id,
    name: draft.name,
    categoryId: draft.categoryId,
    description: draft.description,
    deity: draft.deity,
    material: draft.material,
    single,
    ...(single ? { price: draft.sizes[0].price, mrp: draft.sizes[0].mrp, stock: draft.sizes[0].stock } : {}),
  };
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropping the display-only flag
const withoutSingle = ({ single, ...row }: Row): DraftRowInput => row;

const priceRange = (draft: Draft) => {
  const prices = draft.sizes.map((size) => Number(size.price) || 0).filter(Boolean);
  if (prices.length === 0) return "no prices yet";
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  return low === high ? `₹${low}` : `₹${low}–₹${high}`;
};

/** Finishing drafts: fill in the details, then publish the ones that are ready. */
export function DraftsTable({ drafts, categories }: { drafts: Draft[]; categories: CategoryOption[] }) {
  const [rows, setRows] = useState(() => drafts.map(toRow));
  const [baseline, setBaseline] = useState(() => JSON.stringify(drafts.map(toRow)));
  // New drafts arrive after an upload: add them, keeping what's being typed in the others.
  const [seen, setSeen] = useState(drafts);
  if (seen !== drafts) {
    setSeen(drafts);
    const fresh = drafts.map(toRow);
    const typed = new Map(rows.map((row) => [row.id, row]));
    const before = new Map((JSON.parse(baseline) as Row[]).map((row) => [row.id, row]));
    setRows(fresh.map((row) => (typed.has(row.id) && JSON.stringify(typed.get(row.id)) !== JSON.stringify(before.get(row.id)) ? typed.get(row.id)! : row)));
    setBaseline(JSON.stringify(fresh));
  }
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [state, setState] = useState<DraftsResult | null>(null);
  // One lock for Save, Publish and Delete: a second tap, even in the same instant, waits.
  const lock = useBusy();
  const { pending } = lock;
  const publishing = lock.busy === "publish";
  const { formRef } = useEditorGuard<HTMLFormElement>({ saved: state?.ok ? state : null, dirty: JSON.stringify(rows) !== baseline });

  const byId = new Map(drafts.map((draft) => [draft.id, draft]));
  const chosen = rows.filter((row) => selected.has(row.id)).map((row) => row.id);
  const update = (id: string, field: keyof DraftRowInput, value: string) => setRows((current) => current.map((row) => (row.id === id ? { ...row, [field]: value } : row)));
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = (publish: string[]) => {
    lock.run(publish.length > 0 ? "publish" : "save", async () => {
      const result = await saveDrafts(rows.map(withoutSingle), publish);
      setState(result);
      if (result.ok) {
        setBaseline(JSON.stringify(rows));
        setSelected(new Set());
      }
    });
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send([]);
  };

  if (rows.length === 0) {
    return (
      <p className="rounded-[4px] border border-dashed border-line px-4 py-6 text-center text-sm text-cream/70">
        No drafts. Pieces you add above show up here, hidden from customers until you publish them.
      </p>
    );
  }

  const error = (id: string, field: string) => state?.errors?.[id]?.[field];
  const cell = (row: Row, field: keyof DraftRowInput, label: string, options: { mode?: "decimal" | "numeric"; className?: string; placeholder?: string } = {}) => {
    const id = `${row.id}-${field}`;
    const message = error(row.id, field);
    return (
      <label className={cn("flex min-w-0 flex-col gap-1 text-xs text-cream/70", options.className)}>
        {label}
        <input
          id={id}
          value={String(row[field] ?? "")}
          onChange={(event) => update(row.id, field, event.target.value)}
          inputMode={options.mode}
          placeholder={options.placeholder}
          aria-invalid={message ? true : undefined}
          aria-describedby={message ? `${id}-error` : undefined}
          className={cn(inputClass, "min-h-10 text-sm")}
        />
        {message ? (
          <span id={`${id}-error`} className="text-saffron">
            {message}
          </span>
        ) : null}
      </label>
    );
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-cream/75">
        A piece needs a price, a description and a photo before it can be published. For sizes, festivals and more photos, open it with Edit.
      </p>
      <label className="flex items-center gap-2 text-sm text-cream">
        <input
          type="checkbox"
          className="size-4 accent-gold"
          checked={selected.size === rows.length}
          onChange={(event) => setSelected(event.target.checked ? new Set(rows.map((row) => row.id)) : new Set())}
        />
        Select all ({rows.length})
      </label>
      <ul className={cn("flex flex-col gap-3", pending && "opacity-70")}>
        {rows.map((row) => {
          const draft = byId.get(row.id);
          return (
            <li key={row.id} className={cn("grid grid-cols-1 gap-3 rounded-[4px] border bg-ground/40 p-3 md:grid-cols-[auto_4.5rem_minmax(0,1fr)]", state?.errors?.[row.id] ? "border-saffron" : "border-line")}>
              <input type="checkbox" checked={selected.has(row.id)} onChange={() => toggle(row.id)} aria-label={`Select ${row.name}`} className="mt-2 size-4 accent-gold" />
              <span className="relative size-18 overflow-hidden rounded-[3px] bg-paper">
                {draft?.image ? <Image src={draft.image.url} alt="" fill sizes="72px" style={focusStyle(draft.image.focus)} className="object-cover" /> : null}
                {draft && draft.photoCount > 1 ? <span className="absolute right-1 bottom-1 rounded-full bg-ground/80 px-1.5 text-[0.65rem] text-cream">{draft.photoCount}</span> : null}
              </span>
              <div className="flex min-w-0 flex-col gap-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
                  {cell(row, "name", "Name")}
                  <label className="flex min-w-0 flex-col gap-1 text-xs text-cream/70">
                    Category
                    <select value={row.categoryId} onChange={(event) => update(row.id, "categoryId", event.target.value)} className={cn(inputClass, "min-h-10 text-sm")}>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                    {error(row.id, "categoryId") ? <span className="text-saffron">{error(row.id, "categoryId")}</span> : null}
                  </label>
                  {row.single ? (
                    <>
                      {cell(row, "price", "Price (₹)", { mode: "decimal" })}
                      {cell(row, "mrp", "MRP (₹, optional)", { mode: "decimal" })}
                      {cell(row, "stock", "Stock", { mode: "numeric" })}
                    </>
                  ) : (
                    <p className="text-xs text-cream/70 sm:col-span-2 xl:col-span-3">
                      {draft?.sizes.length} sizes ({draft?.sizes.map((size) => size.label).join(", ")}), {draft ? priceRange(draft) : ""}. Change sizes with Edit.
                      {error(row.id, "price") ? <span className="block text-saffron">{error(row.id, "price")}</span> : null}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                  <label className="flex min-w-0 flex-col gap-1 text-xs text-cream/70">
                    Description
                    <textarea
                      value={row.description}
                      onChange={(event) => update(row.id, "description", event.target.value)}
                      rows={2}
                      maxLength={4000}
                      aria-invalid={error(row.id, "description") ? true : undefined}
                      className={cn(inputClass, "min-h-10 py-2 text-sm")}
                    />
                    {error(row.id, "description") ? <span className="text-saffron">{error(row.id, "description")}</span> : null}
                  </label>
                  {cell(row, "deity", "Deity (optional)", { placeholder: "e.g. Ganesha" })}
                  {cell(row, "material", "Material (optional)", { placeholder: "e.g. Brass" })}
                </div>
                <Link href={`/admin/products/${row.id}`} className="self-start text-sm text-gold underline underline-offset-4">
                  Edit (sizes, photos, festivals)
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-line bg-ground/95 px-1 py-3 backdrop-blur">
        <button type="submit" disabled={pending} aria-busy={lock.busy === "save" || undefined} className={outlineButtonClass}>
          {lock.busy === "save" ? "Saving…" : "Save drafts"}
        </button>
        <button type="button" disabled={pending || chosen.length === 0} aria-busy={publishing || undefined} onClick={() => send(chosen)} className={primaryButtonClass}>
          {publishing ? "Publishing…" : `Publish selected${chosen.length ? ` (${chosen.length})` : ""}`}
        </button>
        {chosen.length ? (
          <ConfirmButton
            lock={lock}
            label={`Delete selected (${chosen.length})`}
            confirmLabel="Delete"
            question={`Delete ${chosen.length} draft${chosen.length === 1 ? "" : "s"} and their photos?`}
            onConfirm={async () => {
              const result = await deleteDrafts(chosen);
              setState(result);
              setSelected(new Set());
              return result;
            }}
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <FormMessage state={state} />
        </div>
      </div>
    </form>
  );
}
