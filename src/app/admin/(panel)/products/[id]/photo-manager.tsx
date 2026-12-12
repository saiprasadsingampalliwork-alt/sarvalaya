"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import { ConfirmButton, FocusPicker, FormMessage, MoveButtons, MultiPhotoInput, SubmitButton } from "../../form-bits";
import { focusStyle, photoGuides } from "@/lib/photo-guides";
import { Icon } from "../../icons";
import { inputClass } from "../../ui";
import { addPhotos, deletePhoto, movePhoto, setPhotoFocus, setPhotoSize, updatePhotoAlt, type ProductActionState } from "../actions";
import { useBusy } from "@/lib/use-busy";

type Photo = { id: string; url: string; alt: string; variantId: string | null; focus: string | null };
type Size = { id: string; label: string };

/** The product's photos: add more, reorder (the first is the main one), describe and delete. */
export function PhotoManager({ productId, photos, sizes }: { productId: string; photos: Photo[]; sizes: Size[] }) {
  const [state, action] = useActionState<ProductActionState | null, FormData>(addPhotos, null);
  const [message, setMessage] = useState<ProductActionState | null>(null);
  const { pending, busy, run } = useBusy();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="flex flex-col gap-4">
      <FormMessage state={message} />
      {photos.length === 0 ? (
        <p className="rounded-[4px] border border-dashed border-line px-4 py-6 text-center text-sm text-cream/70">No photos yet. The shop shows a plain card until you add one.</p>
      ) : (
        <ol className={cn("flex flex-col gap-3", pending && "opacity-70")}>
          {photos.map((photo, index) => (
            <li key={photo.id} className="flex gap-3 rounded-[4px] border border-line bg-ground/40 p-2">
              <span className="relative size-20 shrink-0 overflow-hidden rounded-[3px] bg-paper">
                <Image src={photo.url} alt={photo.alt} fill sizes="80px" style={focusStyle(photo.focus)} className="object-cover" />
                {index === 0 ? <span className="absolute inset-x-0 bottom-0 bg-gold py-0.5 text-center text-[0.6rem] font-semibold tracking-wider text-ground uppercase">Main</span> : null}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <AltField photo={photo} />
                {sizes.length > 0 ? <SizeSelect photo={photo} sizes={sizes} /> : null}
                <FocusControl photo={photo} />
                <span className="flex flex-wrap items-center gap-2">
                  <MoveButtons
                    first={index === 0}
                    last={index === photos.length - 1}
                    label={`photo ${index + 1}`}
                    disabled={pending}
                    busy={busy === `${photo.id}:up` ? "up" : busy === `${photo.id}:down` ? "down" : null}
                    onMove={(direction) => run(`${photo.id}:${direction}`, () => movePhoto(photo.id, direction))}
                  />
                  <ConfirmButton label="Delete" confirmLabel="Delete" question="Delete this photo?" onConfirm={async () => setMessage(await deletePhoto(photo.id))} />
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <form ref={formRef} action={action} className="flex flex-col gap-3 border-t border-line pt-4">
        <input type="hidden" name="productId" value={productId} />
        <label htmlFor="photos" className="flex cursor-pointer flex-col gap-2 text-sm text-cream/85">
          <span className="flex items-center gap-2 font-semibold text-cream">
            <Icon name="plus" className="size-4 text-gold" />
            Add photos
          </span>
        </label>
        <MultiPhotoInput key={JSON.stringify(state)} guide={photoGuides.product} />
        {sizes.length > 0 ? (
          <label className="flex flex-col gap-1 text-xs text-cream/70">
            These photos show
            <select name="variantId" defaultValue="" className={cn(inputClass, "min-h-10 text-sm")}>
              <option value="">Every size</option>
              {sizes.map((size) => (
                <option key={size.id} value={size.id}>
                  Only {size.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <FormMessage state={state} />
        <SubmitButton variant="outline" pendingText="Uploading…" className="self-start">
          Upload
        </SubmitButton>
      </form>
    </div>
  );
}

/** Where the photo's subject is, so square frames in the shop keep it in view. */
function FocusControl({ photo }: { photo: Photo }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(photo.focus ?? "");
  const [status, setStatus] = useState<string | null>(null);
  const { pending, run } = useBusy();
  const changed = value !== (photo.focus ?? "");

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="self-start text-xs text-gold underline underline-offset-4">
        {photo.focus ? "Change the focal point" : "Set a focal point"}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <FocusPicker
        url={photo.url}
        value={value}
        onChange={(next) => {
          setValue(next);
          setStatus(null);
        }}
        guide={photoGuides.product}
      />
      <span className="flex items-center gap-3">
        <button
          type="button"
          disabled={pending || !changed}
          aria-busy={pending || undefined}
          onClick={() =>
            run("focus", async () => {
              const result = await setPhotoFocus(photo.id, value);
              setStatus(result.message);
              if (result.ok) setOpen(false);
            })
          }
          className="inline-flex min-h-9 items-center rounded-[3px] border border-gold px-3 text-sm text-gold hover:bg-gold hover:text-ground disabled:border-line disabled:text-cream/60"
        >
          {pending ? "Saving…" : "Save focal point"}
        </button>
        <button type="button" onClick={() => { setValue(photo.focus ?? ""); setOpen(false); }} className="text-sm text-cream/75 underline underline-offset-4">
          Cancel
        </button>
        {status ? <span role="status" className="text-xs text-cream/75">{status}</span> : null}
      </span>
    </div>
  );
}

function AltField({ photo }: { photo: Photo }) {
  const [value, setValue] = useState(photo.alt);
  const [status, setStatus] = useState<string | null>(null);
  const { pending, run } = useBusy();
  const changed = value.trim() !== photo.alt;

  return (
    <span className="flex gap-2">
      <label htmlFor={`alt-${photo.id}`} className="sr-only">
        Describe this photo
      </label>
      <input id={`alt-${photo.id}`} value={value} onChange={(event) => { setValue(event.target.value); setStatus(null); }} maxLength={200} placeholder="Describe the photo" className={cn(inputClass, "min-h-9 text-sm")} />
      {changed || status ? (
        <button
          type="button"
          disabled={pending || !changed}
          aria-busy={pending || undefined}
          onClick={() => run("alt", async () => setStatus((await updatePhotoAlt(photo.id, value)).message))}
          className="inline-flex min-h-9 shrink-0 items-center rounded-[3px] border border-gold px-3 text-sm text-gold hover:bg-gold hover:text-ground disabled:border-line disabled:text-cream/60"
        >
          {pending ? "Saving" : changed ? "Save" : status}
        </button>
      ) : null}
    </span>
  );
}

/** Which size a photo shows: when a customer picks that size, its photos lead the gallery. */
function SizeSelect({ photo, sizes }: { photo: Photo; sizes: Size[] }) {
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);
  return (
    <label className="flex items-center gap-2 text-xs text-cream/70">
      Shows
      <select
        defaultValue={photo.variantId ?? ""}
        disabled={pending}
        onChange={(event) => {
          const value = event.target.value || null;
          startTransition(async () => setStatus((await setPhotoSize(photo.id, value)).message));
        }}
        className={cn(inputClass, "min-h-9 w-auto py-0 text-sm")}
      >
        <option value="">Every size</option>
        {sizes.map((size) => (
          <option key={size.id} value={size.id}>
            Only {size.label}
          </option>
        ))}
      </select>
      <span role="status">{pending ? "…" : status}</span>
    </label>
  );
}
