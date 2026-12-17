"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/cn";
import { useBusy } from "@/lib/use-busy";
import { photoFitAdvice, type PhotoGuide } from "@/lib/photo-guides";
import { Icon } from "./icons";
import { shrinkInput } from "./photo-resize";
import { outlineButtonClass, primaryButtonClass } from "./ui";

/** Interactive pieces shared by the staff panel's forms. */

export function FormMessage({ state }: { state: { ok: boolean; message: string } | null | undefined }) {
  if (!state?.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={cn("border-l-2 pl-3 text-sm text-cream", state.ok ? "border-gold" : "border-saffron")}>
      {state.message}
    </p>
  );
}

export function SubmitButton({ children, pendingText = "Saving…", variant = "primary", className }: { children: ReactNode; pendingText?: string; variant?: "primary" | "outline" | "plain"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={cn(variant === "primary" ? primaryButtonClass : variant === "outline" ? outlineButtonClass : "inline-flex items-center", className)}>
      {pending ? pendingText : children}
    </button>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-saffron">
      {message}
    </p>
  );
}

/** The width and height of a chosen photo file. */
export function photoSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
      URL.revokeObjectURL(url);
    };
    image.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    image.src = url;
  });
}

/** Checks a chosen photo against its frame in the shop; empty when it fits. */
export async function checkPhoto(file: File, guide: PhotoGuide) {
  const size = await photoSize(file);
  return size ? photoFitAdvice(size.width, size.height, guide) : [];
}

/** The recommended shape and size for a photo, and a tip on framing it. */
export function PhotoAdvice({ guide, id, warnings = [], notes = [], busy }: { guide: PhotoGuide; id?: string; warnings?: string[]; notes?: string[]; busy?: boolean }) {
  return (
    <div id={id} className="flex flex-col gap-1 text-xs">
      <p className="text-cream/70">
        <span className="font-semibold text-cream/85">Best size:</span> {guide.size}, {guide.shape}. {guide.tip} Large photos are made smaller automatically.
      </p>
      {busy ? (
        <p role="status" className="text-cream/80">
          Preparing the photo…
        </p>
      ) : null}
      {notes.map((note) => (
        <p key={note} role="status" className="text-cream/80">
          {note}
        </p>
      ))}
      {warnings.map((warning) => (
        <p key={warning} role="status" className="flex gap-1.5 text-saffron">
          <Icon name="alert" className="mt-px size-3.5 shrink-0" />
          {warning}
        </p>
      ))}
    </div>
  );
}

/**
 * A photo field that shows the chosen (or current) photo before saving, in the same shape as its
 * frame in the shop, so what will be trimmed shows here too.
 */
export function PhotoField({
  name = "photo",
  current,
  label,
  error,
  guide,
  required,
  focusName,
  focus: initialFocus,
}: {
  name?: string;
  current?: string | null;
  label: string;
  error?: string;
  guide: PhotoGuide;
  required?: boolean;
  /** Set to let staff pick the focal point; sent as a field of this name. */
  focusName?: string;
  focus?: string | null;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [focus, setFocus] = useState(initialFocus ?? "");
  const shown = preview ?? current ?? null;
  const adviceId = `${name}-advice`;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-cream">{label}</span>
      <label
        style={{ aspectRatio: guide.ratio }}
        className={cn(
          "group relative flex max-h-80 cursor-pointer items-center justify-center overflow-hidden rounded-[4px] border border-dashed bg-band/60 transition-colors hover:border-gold",
          error ? "border-saffron" : "border-line",
        )}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file
          <img src={shown} alt="" className="absolute inset-0 size-full object-cover" style={focus ? { objectPosition: focus } : undefined} />
        ) : null}
        <span className={cn("relative flex flex-col items-center gap-1.5 rounded-[4px] px-4 py-3 text-center text-sm", shown ? "bg-ground/80 text-cream opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : "text-cream/75")}>
          <Icon name="image" className="size-6 text-gold" />
          {shown ? "Choose a different photo" : "Choose a photo"}
          <span className="text-xs text-cream/60">JPG, PNG or WebP, up to 4 MB</span>
        </span>
        <input
          type="file"
          name={name}
          accept="image/jpeg,image/png,image/webp,image/avif"
          required={required && !current}
          aria-describedby={adviceId}
          className="sr-only"
          onChange={async (event) => {
            const input = event.currentTarget;
            if (!input.files?.[0]) {
              setPreview(null);
              setWarnings([]);
              setNotes([]);
              return;
            }
            setBusy(true);
            const { files, notes: madeSmaller } = await shrinkInput(input, guide.maxSide);
            setBusy(false);
            setPreview(URL.createObjectURL(files[0]));
            setNotes(madeSmaller);
            setWarnings(await checkPhoto(files[0], guide));
            // A new photo starts centred.
            setFocus("");
          }}
        />
      </label>
      <PhotoAdvice id={adviceId} guide={guide} warnings={warnings} notes={notes} busy={busy} />
      {error ? <p className="text-sm text-saffron">{error}</p> : null}
      {focusName ? (
        <>
          <input type="hidden" name={focusName} value={focus} />
          {shown ? <FocusPicker url={shown} value={focus} onChange={setFocus} guide={guide} /> : null}
        </>
      ) : null}
    </div>
  );
}

/** A file input for several photos at once, with a preview of each, the size advice and a check of each file. */
export function MultiPhotoInput({ name = "photos", guide, className }: { name?: string; guide: PhotoGuide; className?: string }) {
  const [warnings, setWarnings] = useState<string[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [previews, setPreviews] = useState<{ url: string; name: string }[]>([]);
  const adviceId = `${name}-advice`;

  // Free the browser's copies of the previous previews when they are replaced or the field goes.
  useEffect(() => () => previews.forEach((preview) => URL.revokeObjectURL(preview.url)), [previews]);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <input
        id={name}
        type="file"
        name={name}
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        aria-describedby={adviceId}
        onChange={async (event) => {
          setBusy(true);
          const { files, notes: madeSmaller } = await shrinkInput(event.currentTarget, guide.maxSide);
          setBusy(false);
          setPreviews(files.map((file) => ({ url: URL.createObjectURL(file), name: file.name })));
          setNotes(madeSmaller);
          const checks = await Promise.all(files.map(async (file) => (await checkPhoto(file, guide)).map((warning) => `${file.name}: ${warning}`)));
          setWarnings(checks.flat());
        }}
        className="max-w-full text-xs text-cream/80 file:mr-3 file:rounded-[2px] file:border file:border-gold file:bg-transparent file:px-3 file:py-1.5 file:text-gold"
      />
      {previews.length ? (
        <ul aria-label={`${previews.length} ${previews.length === 1 ? "photo" : "photos"} chosen`} className="mt-1 flex flex-wrap justify-start gap-2">
          {previews.map((preview) => (
            <li key={preview.url} className="w-24">
              <span style={{ aspectRatio: guide.ratio }} className="block overflow-hidden rounded-[3px] border border-line bg-band/60">
                {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the chosen file */}
                <img src={preview.url} alt={`Preview of ${preview.name}`} className="size-full object-cover" />
              </span>
              <span className="mt-1 block truncate text-[11px] text-cream/65" title={preview.name}>
                {preview.name}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <PhotoAdvice id={adviceId} guide={guide} warnings={warnings} notes={notes} busy={busy} />
    </div>
  );
}

/**
 * Choosing where a photo's subject is, so the shop trims around it. Click the photo (or use the
 * arrow keys) to place the point; the small frames show how each shape in the shop will look.
 */
export function FocusPicker({ url, value, onChange, guide }: { url: string; value: string; onChange: (value: string) => void; guide: PhotoGuide }) {
  const [x, y] = (value || "50% 50%").split(" ").map((part) => Number.parseInt(part, 10));
  const place = (nextX: number, nextY: number) => {
    const clamp = (number: number) => Math.round(Math.min(100, Math.max(0, number)));
    onChange(`${clamp(nextX)}% ${clamp(nextY)}%`);
  };

  return (
    <div className="flex flex-col gap-2 rounded-[4px] border border-line bg-ground/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-cream">Focal point</span>
        {value && value !== "50% 50%" ? (
          <button type="button" onClick={() => onChange("")} className="text-xs text-cream/75 underline underline-offset-4 hover:text-gold">
            Back to the centre
          </button>
        ) : null}
      </div>
      <p className="text-xs text-cream/65">Click the subject (a face, the idol) so it stays in view when the photo is trimmed to fit.</p>
      <div className="flex flex-wrap items-start gap-3">
        <button
          type="button"
          className="relative w-full max-w-64 cursor-crosshair overflow-hidden rounded-[3px] focus-visible:outline-2 focus-visible:outline-gold"
          aria-label={`Focal point: ${x}% across, ${y}% down. Click the photo or use the arrow keys to move it.`}
          onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            place(((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100);
          }}
          onKeyDown={(event) => {
            const step = event.shiftKey ? 10 : 2;
            const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            place(x + move[0], y + move[1]);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- the whole photo, to pick a point on */}
          <img src={url} alt="" className="block h-auto w-full" draggable={false} />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgb(0_0_0/0.5)]"
            style={{ left: `${x}%`, top: `${y}%` }}
          />
        </button>
        <div className="flex flex-wrap items-end gap-2">
          {guide.frames.map((frame) => (
            <figure key={frame.label} className="flex flex-col gap-1">
              <span className="block overflow-hidden rounded-[3px] border border-line" style={{ width: frame.ratio >= 1 ? 112 : Math.round(112 * frame.ratio), aspectRatio: frame.ratio }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small preview of the trimmed photo */}
                <img src={url} alt="" className="size-full object-cover" style={{ objectPosition: `${x}% ${y}%` }} />
              </span>
              <figcaption className="text-[0.7rem] text-cream/65">{frame.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A button that asks before doing something that can't be undone. */
export function ConfirmButton({
  onConfirm,
  label,
  confirmLabel,
  question,
  icon = "trash",
  className,
  lock,
  compact = false,
}: {
  onConfirm: () => Promise<{ ok: boolean; message: string } | void>;
  label: string;
  confirmLabel: string;
  question: string;
  icon?: "trash";
  className?: string;
  /** The `useBusy()` of the row or table this sits in, so Delete and that row's other buttons wait for each other. */
  lock?: ReturnType<typeof useBusy>;
  /** On phones show only the bin (the word stays for screen readers), for rows with many buttons. */
  compact?: boolean;
}) {
  const [asking, setAsking] = useState(false);
  const own = useBusy();
  const { pending, run } = lock ?? own;
  const [message, setMessage] = useState<string | null>(null);

  if (!asking) {
    return (
      <span className="inline-flex flex-col items-start gap-1">
        <button type="button" disabled={pending} onClick={() => setAsking(true)} className={cn("inline-flex min-h-10 items-center gap-1.5 text-sm text-cream/70 hover:text-saffron disabled:opacity-50", compact && "max-sm:min-w-10 max-sm:justify-center", className)}>
          <Icon name={icon} className="size-4" />
          <span className={cn(compact && "max-sm:sr-only")}>{label}</span>
        </button>
        {message ? <span className="text-xs text-saffron">{message}</span> : null}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-sm">
      <span className="text-cream">{question}</span>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending || undefined}
        onClick={() =>
          run("confirm", async () => {
            const result = await onConfirm();
            setAsking(false);
            if (result && !result.ok) setMessage(result.message);
          })
        }
        className="inline-flex min-h-9 items-center rounded-[2px] border border-saffron bg-saffron px-3 font-semibold text-on-saffron disabled:opacity-60"
      >
        {confirmLabel}
      </button>
      <button type="button" disabled={pending} onClick={() => setAsking(false)} className="min-h-9 px-2 text-cream/75 underline underline-offset-4 disabled:opacity-50">
        Keep it
      </button>
    </span>
  );
}

/** Up and down buttons for moving an item in a list. */
export function MoveButtons({
  onMove,
  first,
  last,
  label,
  disabled = false,
  busy = null,
}: {
  onMove: (direction: "up" | "down") => void;
  first: boolean;
  last: boolean;
  label: string;
  /** Another change is being saved: wait for it. */
  disabled?: boolean;
  /** Which arrow's move is being saved, for its turning ring. */
  busy?: "up" | "down" | null;
}) {
  const base = "flex size-9 items-center justify-center rounded-[3px] border border-line text-cream/80 hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-line disabled:hover:text-cream/80";
  return (
    <span className="flex gap-1">
      <button type="button" disabled={first || disabled} aria-busy={busy === "up" || undefined} onClick={() => onMove("up")} className={cn(base, "busy-icon")} aria-label={`Move ${label} up`}>
        <Icon name="up" className="size-4" />
      </button>
      <button type="button" disabled={last || disabled} aria-busy={busy === "down" || undefined} onClick={() => onMove("down")} className={cn(base, "busy-icon")} aria-label={`Move ${label} down`}>
        <Icon name="down" className="size-4" />
      </button>
    </span>
  );
}

/** A switch styled like the product list's, for use inside a form (submits "on" when checked). */
export function SwitchField({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full border border-line bg-band transition-colors peer-checked:border-gold peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold after:absolute after:top-0.5 after:left-0.5 after:size-4.5 after:rounded-full after:bg-cream/60 after:transition-all peer-checked:after:left-[1.1rem] peer-checked:after:bg-ground" />
      <span className="text-sm">
        <span className="block font-semibold text-cream">{label}</span>
        {hint ? <span className="block text-xs text-cream/65">{hint}</span> : null}
      </span>
    </label>
  );
}
