"use client";

import { useEditorGuard } from "../editor-guard";
import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { ConfirmButton, FieldError, FormMessage, MoveButtons, PhotoField, SubmitButton, SwitchField } from "../form-bits";
import { photoGuides } from "@/lib/photo-guides";
import { Field, Panel, inputClass } from "../ui";
import { deleteGroup, moveGroup, saveGroup, setGroupActive, type GroupKind, type GroupState } from "./actions";
import { useBusy } from "@/lib/use-busy";

export type GroupRow = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  isActive: boolean;
  products: number;
  children?: GroupRow[];
};

const base = { category: "/admin/categories", festival: "/admin/festivals" } as const;

/** One row of the category tree or festival list, with its actions. */
export function GroupItem({ kind, row, index, count, nested = false }: { kind: GroupKind; row: GroupRow; index: number; count: number; nested?: boolean }) {
  const lock = useBusy();
  const { pending, busy, run } = lock;
  const [message, setMessage] = useState<GroupState | null>(null);
  const shopHref = kind === "category" ? `/shop?category=${row.slug}` : `/shop?festival=${row.slug}`;

  return (
    <li className={cn(nested && "ml-3 border-l border-line pl-3 sm:ml-10 sm:pl-4")}>
      <div className={cn("flex flex-wrap items-center gap-3 rounded-[4px] border border-line bg-ground/40 p-2.5", !row.isActive && "opacity-60", pending && "opacity-70")}>
        <span className="relative size-12 shrink-0 overflow-hidden rounded-[3px] bg-band">
          {row.imageUrl ? <Image src={row.imageUrl} alt="" fill sizes="48px" className="object-cover" /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <Link href={`${base[kind]}/${row.id}`} className="block truncate font-semibold text-cream hover:text-gold">
            {row.name}
          </Link>
          <span className="block text-xs text-cream/60">
            /{row.slug} · {row.products} product{row.products === 1 ? "" : "s"}
            {row.children?.length ? ` · ${row.children.length} sub-categor${row.children.length === 1 ? "y" : "ies"}` : ""}
            {row.isActive ? "" : " · switched off"}
          </span>
        </span>
        <span className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <MoveButtons
            first={index === 0}
            last={index === count - 1}
            label={row.name}
            disabled={pending}
            busy={busy === "up" || busy === "down" ? busy : null}
            onMove={(direction) => run(direction, () => moveGroup(kind, row.id, direction))}
          />
          <button
            type="button"
            disabled={pending}
            aria-busy={busy === "active" || undefined}
            onClick={() => run("active", () => setGroupActive(kind, row.id, !row.isActive))}
            className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-line px-3 text-sm whitespace-nowrap text-cream/85 hover:border-gold disabled:opacity-60 max-sm:flex-auto"
          >
            {row.isActive ? "Switch off" : "Switch on"}
          </button>
          <Link href={`${base[kind]}/${row.id}`} className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-gold px-3 text-sm whitespace-nowrap text-gold hover:bg-gold hover:text-ground max-sm:flex-auto">
            Edit
          </Link>
          {row.isActive ? (
            <Link href={shopHref} target="_blank" className="hidden text-xs text-cream/60 underline underline-offset-4 hover:text-gold sm:inline">
              View
            </Link>
          ) : null}
          <ConfirmButton compact lock={lock} label="Delete" confirmLabel="Delete" question={`Delete ${row.name}?`} onConfirm={async () => setMessage(await deleteGroup(kind, row.id))} />
        </span>
      </div>
      {message && !message.ok ? <p className="mt-1 text-sm text-saffron">{message.message}</p> : null}
      {row.children?.length ? (
        <ul className="mt-2 flex flex-col gap-2">
          {row.children.map((child, childIndex) => (
            <GroupItem key={child.id} kind={kind} row={child} index={childIndex} count={row.children!.length} nested />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

type GroupValues = { id: string; name: string; slug: string; description: string; parentId: string; imageUrl: string | null; imageFocus: string | null; isActive: boolean };

/** Create or edit a category or festival. */
export function GroupForm({ kind, group, parents }: { kind: GroupKind; group: GroupValues; parents?: { id: string; name: string }[] }) {
  const [state, action] = useActionState<GroupState | null, FormData>(saveGroup, null);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });
  const typed = state && !state.ok ? state.values : undefined;
  const value = (field: "name" | "slug" | "description" | "parentId") => typed?.[field] ?? group[field];
  const error = (field: string) => state?.errors?.[field];
  const label = kind === "category" ? "category" : "festival";

  return (
    <form ref={formRef} action={action} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={group.id} />
      <Panel title="Details" className="rounded-[6px]">
        <div className="flex flex-col gap-5">
          <Field label="Name" htmlFor="name">
            <input id="name" name="name" defaultValue={value("name")} required maxLength={60} className={inputClass} aria-invalid={error("name") ? true : undefined} />
            <FieldError id="name-error" message={error("name")} />
          </Field>
          <Field
            label="Web address"
            htmlFor="slug"
            hint={group.id ? "Changing it breaks old links and bookmarks to this page." : "Leave empty to make one from the name."}
          >
            <span className="flex items-center rounded-[2px] border border-line bg-band focus-within:border-gold">
              <span className="pl-3 text-sm whitespace-nowrap text-cream/55">{kind === "category" ? "/shop?category=" : "/shop?festival="}</span>
              <input id="slug" name="slug" defaultValue={value("slug")} maxLength={60} placeholder="pooja-thali" className="min-h-11 w-full bg-transparent pr-3 text-cream placeholder:text-cream/40 focus:outline-none" />
            </span>
            <FieldError id="slug-error" message={error("slug")} />
          </Field>
          {kind === "category" && parents ? (
            <Field label="Sits under" htmlFor="parentId" hint="Top-level categories appear in the header’s Shop menu; sub-categories appear inside them.">
              <select id="parentId" name="parentId" defaultValue={value("parentId")} className={inputClass}>
                <option value="">Nothing: a top-level category</option>
                {parents
                  .filter((parent) => parent.id !== group.id)
                  .map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.name}
                    </option>
                  ))}
              </select>
              <FieldError id="parentId-error" message={error("parentId")} />
            </Field>
          ) : null}
          <Field label="Description (optional)" htmlFor="description" hint="A line or two shown at the top of its shop page.">
            <textarea id="description" name="description" rows={3} maxLength={500} defaultValue={value("description")} className={`${inputClass} py-2`} />
          </Field>
          <SwitchField name="isActive" label={`Show this ${label} in the shop`} defaultChecked={typed ? typed.isActive === "on" : group.isActive} />
        </div>
      </Panel>
      <div className="flex flex-col gap-5">
        <Panel title="Picture" className="rounded-[6px]">
          <PhotoField current={group.imageUrl} label={`${kind === "category" ? "Category" : "Festival"} picture (optional)`} guide={photoGuides.collection} error={error("photo")} focusName="imageFocus" focus={group.imageFocus} />
          {group.imageUrl ? (
            <label className="mt-3 flex items-center gap-2 text-sm text-cream/80">
              <input type="checkbox" name="removePhoto" className="size-4 accent-[var(--gold)]" />
              Remove the picture
            </label>
          ) : null}
        </Panel>
        <FormMessage state={state} />
        <SubmitButton className="self-start">{group.id ? "Save" : `Add ${label}`}</SubmitButton>
      </div>
    </form>
  );
}
