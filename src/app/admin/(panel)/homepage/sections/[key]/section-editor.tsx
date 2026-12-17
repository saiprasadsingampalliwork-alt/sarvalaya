"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import Image from "next/image";
import { cn } from "@/lib/cn";
import { toShopInput } from "@/lib/admin/schedule";
import { photoGuides } from "@/lib/photo-guides";
import { hasFocus, type FieldSpec, type ProductPick, type SectionContent, type SectionSpec } from "@/lib/home-sections";
import { checkPhoto, FocusPicker, FormMessage, MoveButtons, PhotoAdvice } from "../../../form-bits";
import { Icon } from "../../../icons";
import { inputClass, outlineButtonClass, Panel, primaryButtonClass } from "../../../ui";
import { saveSectionContent, storeSectionDraft, type SectionState } from "../../actions";
import { SectionPreview } from "./section-preview";
import { saveShortcutHint, useEditorGuard } from "../../../editor-guard";
import { shrinkInput } from "../../../photo-resize";

export type PickProduct = { id: string; name: string; imageUrl: string | null; category: string };
export type CategoryOption = { slug: string; name: string; parent: string | null };

type Row = Record<string, string> & { _key: string };

const stripKey = (row: Row) => Object.fromEntries(Object.entries(row).filter(([field]) => field !== "_key"));

let rowCount = 0;
const withKeys = (items: Record<string, string>[]): Row[] => items.map((item) => ({ ...item, _key: `row-${rowCount++}` }));
const move = <T,>(list: T[], index: number, direction: "up" | "down") => {
  const next = [...list];
  const swap = direction === "up" ? index - 1 : index + 1;
  [next[index], next[swap]] = [next[swap], next[index]];
  return next;
};

/** One field of the section or of a list item. Photo fields send a file named `file:<path>`. */
function FieldInput({
  spec,
  path,
  value,
  error,
  onChange,
  version,
  focus,
  onFocusChange,
}: {
  spec: FieldSpec;
  path: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  version: number;
  focus?: string;
  onFocusChange?: (value: string) => void;
}) {
  const id = path.replaceAll(".", "-");
  const [preview, setPreview] = useState<{ version: number; url: string; warnings: string[]; notes: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const guide = photoGuides[spec.photo ?? "guide"];
  const describedBy = [spec.hint ? `${id}-hint` : null, spec.kind === "image" ? `${id}-advice` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };

  let control;
  if (spec.kind === "image") {
    // A chosen file shows until the next save; then the saved photo shows.
    const chosen = preview?.version === version ? preview : null;
    const shown = chosen?.url ?? value;
    control = (
      <>
      <label
        // Same shape as the photo's frame in the shop, so what gets trimmed shows here too.
        style={{ aspectRatio: guide.ratio }}
        className={cn(
          "group relative flex max-w-sm cursor-pointer items-center justify-center overflow-hidden rounded-[4px] border border-dashed bg-band/60 hover:border-gold",
          error ? "border-saffron" : "border-line",
        )}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- the current photo or a local preview of the chosen file
          <img src={shown} alt="" className="absolute inset-0 size-full object-cover" style={focus ? { objectPosition: focus } : undefined} />
        ) : null}
        <span className={cn("relative flex flex-col items-center gap-1 rounded-[4px] px-3 py-2 text-center text-sm", shown ? "bg-ground/80 text-cream opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : "text-cream/75")}>
          <Icon name="image" className="size-5 text-gold" />
          {shown ? "Choose a different photo" : "Choose a photo"}
          <span className="text-xs text-cream/60">JPG, PNG or WebP, up to 4 MB</span>
        </span>
        <input
          key={version}
          {...common}
          type="file"
          name={`file:${path}`}
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="sr-only"
          onChange={async (event) => {
            const input = event.currentTarget;
            if (!input.files?.[0]) return setPreview(null);
            setBusy(true);
            const { files, notes } = await shrinkInput(input, guide.maxSide);
            setBusy(false);
            setPreview({ version, url: URL.createObjectURL(files[0]), warnings: await checkPhoto(files[0], guide), notes });
            onFocusChange?.("");
          }}
        />
      </label>
      <PhotoAdvice id={`${id}-advice`} guide={guide} warnings={chosen?.warnings} notes={chosen?.notes} busy={busy} />
      {onFocusChange && shown ? <FocusPicker url={shown} value={focus ?? ""} onChange={onFocusChange} guide={guide} /> : null}
      </>
    );
  } else if (spec.kind === "textarea") {
    control = <textarea {...common} value={value} maxLength={spec.max} rows={3} onChange={(event) => onChange(event.target.value)} className={cn(inputClass, "py-2.5", error && "border-saffron")} />;
  } else {
    control = (
      <input
        {...common}
        type={spec.kind === "number" ? "number" : "text"}
        inputMode={spec.kind === "number" ? "numeric" : undefined}
        min={spec.kind === "number" ? spec.min : undefined}
        max={spec.kind === "number" ? spec.max : undefined}
        maxLength={spec.kind === "number" ? undefined : spec.max}
        value={value}
        placeholder={spec.placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={cn(inputClass, error && "border-saffron")}
      />
    );
  }

  return (
    <div className={cn("flex flex-col gap-1.5", (spec.kind === "textarea" || spec.kind === "image") && "sm:col-span-2")}>
      <label htmlFor={id} className="text-sm font-semibold text-cream">
        {spec.label}
      </label>
      {control}
      {spec.hint ? (
        <p id={`${id}-hint`} className="text-xs text-cream/65">
          {spec.hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-saffron">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ProductsEditor({
  spec,
  value,
  onChange,
  products,
  categories,
  errors,
}: {
  spec: NonNullable<SectionSpec["products"]>;
  value: ProductPick;
  onChange: (value: ProductPick) => void;
  products: PickProduct[];
  categories: CategoryOption[];
  errors: Record<string, string>;
}) {
  const [choice, setChoice] = useState("");
  const picked = value.picked.map((id) => products.find((product) => product.id === id)).filter((product) => product !== undefined);
  const available = products.filter((product) => !value.picked.includes(product.id));
  const fixed = spec.minCount === spec.maxCount;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-cream/75">{spec.hint}</p>

      {spec.picked ? (
        <div className="flex flex-col gap-2.5">
          <h3 className="text-sm font-semibold text-cream">Hand-picked pieces</h3>
          {picked.length === 0 ? (
            <p className="rounded-[4px] border border-dashed border-line px-4 py-4 text-center text-sm text-cream/70">None picked: the section shows pieces from the categories below.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {picked.map((product, index) => (
                <li key={product.id} className="flex items-center gap-3 rounded-[4px] border border-line bg-ground/40 p-2">
                  <span className="w-5 text-center text-sm text-cream/50">{index + 1}</span>
                  <span className="relative size-11 shrink-0 overflow-hidden rounded-[3px] bg-paper">
                    {product.imageUrl ? <Image src={product.imageUrl} alt="" fill sizes="44px" className="object-cover" /> : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-cream">{product.name}</span>
                    <span className="block text-xs text-cream/60">
                      {product.category}
                      {index >= value.count ? ` · not shown (only ${value.count} fit)` : ""}
                    </span>
                  </span>
                  <MoveButtons first={index === 0} last={index === picked.length - 1} label={product.name} onMove={(direction) => onChange({ ...value, picked: move(value.picked, index, direction) })} />
                  <button
                    type="button"
                    onClick={() => onChange({ ...value, picked: value.picked.filter((id) => id !== product.id) })}
                    className="flex size-9 items-center justify-center text-cream/70 hover:text-saffron"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Icon name="close" className="size-4" />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap gap-2">
            <label htmlFor="pick-add" className="sr-only">
              Add a piece
            </label>
            <select id="pick-add" value={choice} onChange={(event) => setChoice(event.target.value)} className={cn(inputClass, "w-auto min-w-0 flex-1")}>
              <option value="">Add a piece…</option>
              {available.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.category})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!choice}
              onClick={() => {
                onChange({ ...value, picked: [...value.picked, choice] });
                setChoice("");
              }}
              className={outlineButtonClass}
            >
              Add
            </button>
          </div>
        </div>
      ) : null}

      <fieldset className="flex flex-col gap-2" aria-describedby={errors["products.categories"] ? "products-categories-error" : undefined}>
        <legend className="mb-1 text-sm font-semibold text-cream">{spec.picked ? "Fill the rest from these categories" : "Top up from these categories"}</legend>
        <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
          {categories.map((category) => (
            <label key={category.slug} className={cn("flex min-h-9 cursor-pointer items-center gap-2.5 text-sm text-cream", category.parent && "pl-6")}>
              <input
                type="checkbox"
                checked={value.categories.includes(category.slug)}
                onChange={(event) =>
                  onChange({ ...value, categories: event.target.checked ? [...value.categories, category.slug] : value.categories.filter((slug) => slug !== category.slug) })
                }
                className="size-4.5 accent-[var(--gold)]"
              />
              {category.name}
            </label>
          ))}
        </div>
        <p className="text-xs text-cream/65">A main category includes everything inside it.</p>
        {errors["products.categories"] ? (
          <p id="products-categories-error" className="text-sm text-saffron">
            {errors["products.categories"]}
          </p>
        ) : null}
      </fieldset>

      {fixed ? (
        <p className="text-sm text-cream/75">Shows {spec.maxCount} pieces.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="products-count" className="text-sm font-semibold text-cream">
            How many pieces to show
          </label>
          <input
            id="products-count"
            type="number"
            min={spec.minCount}
            max={spec.maxCount}
            value={value.count}
            onChange={(event) => onChange({ ...value, count: Number(event.target.value) })}
            className={cn(inputClass, "w-28")}
          />
          <p className="text-xs text-cream/65">
            Between {spec.minCount} and {spec.maxCount}.
          </p>
        </div>
      )}
    </div>
  );
}

/** The section's settings as the form holds them: times as datetime-local values, in India time. */
export type SettingsValues = { name: string; visible: boolean; showFrom: string; showUntil: string };

function SettingsPanel({ isOriginal, value, onChange, errors }: { isOriginal: boolean; value: SettingsValues; onChange: (value: SettingsValues) => void; errors: Record<string, string> }) {
  const set = <K extends keyof SettingsValues>(key: K, next: SettingsValues[K]) => onChange({ ...value, [key]: next });
  const time = (key: "showFrom" | "showUntil", label: string, hint: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`settings-${key}`} className="text-sm font-semibold text-cream">
        {label}
      </label>
      <span className="flex gap-2">
        <input
          id={`settings-${key}`}
          type="datetime-local"
          value={value[key]}
          onChange={(event) => set(key, event.target.value)}
          aria-invalid={errors[`settings.${key}`] ? true : undefined}
          aria-describedby={`settings-${key}-hint`}
          className={cn(inputClass, "[color-scheme:dark]", errors[`settings.${key}`] && "border-saffron")}
        />
        {value[key] ? (
          <button type="button" onClick={() => set(key, "")} className="shrink-0 px-2 text-sm text-cream/75 underline underline-offset-4">
            Clear
          </button>
        ) : null}
      </span>
      <p id={`settings-${key}-hint`} className="text-xs text-cream/65">
        {hint}
      </p>
      {errors[`settings.${key}`] ? <p className="text-sm text-saffron">{errors[`settings.${key}`]}</p> : null}
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {isOriginal ? null : (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="settings-name" className="text-sm font-semibold text-cream">
            Name in the staff panel
          </label>
          <input id="settings-name" value={value.name} maxLength={60} onChange={(event) => set("name", event.target.value)} className={cn(inputClass, errors["settings.name"] && "border-saffron")} />
          <p className="text-xs text-cream/65">Only staff see this, e.g. “Diwali idols”.</p>
          {errors["settings.name"] ? <p className="text-sm text-saffron">{errors["settings.name"]}</p> : null}
        </div>
      )}

      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={value.visible} onChange={(event) => set("visible", event.target.checked)} className="mt-0.5 size-4.5 accent-[var(--gold)]" />
        <span>
          <span className="block font-semibold text-cream">Show this section on the home page</span>
          <span className="block text-xs text-cream/65">Same as the tick in Homepage › Sections. With a schedule below, it shows only between those times.</span>
        </span>
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-semibold text-cream">When it shows (India time)</legend>
        <p className="text-xs text-cream/65">Leave both empty to show it whenever it’s switched on. Useful for festival sections: it appears and disappears by itself.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {time("showFrom", "Show from", "Empty: from now.")}
          {time("showUntil", "Show until", "Empty: no end.")}
        </div>
      </fieldset>
    </div>
  );
}

/** A datetime-local value (India time) as an ISO time, or null. */
const fromShopInput = (value: string) => (value ? new Date(`${value}:00+05:30`).toISOString() : null);

export function SectionEditor({
  sectionId,
  isOriginal,
  spec,
  content,
  defaults,
  settings: initialSettings,
  products,
  categories,
}: {
  sectionId: string;
  isOriginal: boolean;
  settings: SettingsValues;
  spec: SectionSpec;
  content: SectionContent;
  defaults: SectionContent;
  products: PickProduct[];
  categories: CategoryOption[];
}) {
  const [fields, setFields] = useState(content.fields);
  const [items, setItems] = useState(() => withKeys(content.items));
  const [pick, setPick] = useState(content.products);
  const [settings, setSettings] = useState(initialSettings);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Keep the live preview in step: a moment after each change, store the draft and redraw.
  const draft = JSON.stringify({ fields, items: items.map(stripKey), products: pick });
  useEffect(() => {
    const timer = window.setTimeout(async () => {
      await storeSectionDraft(sectionId, draft);
      setPreviewVersion((current) => current + 1);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [sectionId, draft]);
  // Bumped after each successful save, to clear the chosen photo files.
  const [version, setVersion] = useState(0);
  // What was last saved, to tell whether anything has changed since (set on the first render and
  // again after each save).
  const current = `${draft}\n${JSON.stringify(settings)}`;
  const [baseline, setBaseline] = useState<string | null>(null);
  if (baseline === null) setBaseline(current);
  const { formRef } = useEditorGuard({ saved: version, dirty: baseline !== null && baseline !== current });
  const [state, setState] = useState<SectionState | null>(null);
  const [pending, startTransition] = useTransition();
  const errors = state?.errors ?? {};
  const list = spec.list;

  const load = (next: SectionContent) => {
    setFields(next.fields);
    setItems(withKeys(next.items));
    setPick(next.products);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("content", draft);
    formData.set("settings", JSON.stringify({ ...settings, showFrom: fromShopInput(settings.showFrom), showUntil: fromShopInput(settings.showUntil) }));
    startTransition(async () => {
      const result = await saveSectionContent(sectionId, formData);
      setState(result);
      if (result.ok && result.content) {
        load(result.content);
        if (result.settings) setSettings({ ...result.settings, showFrom: toShopInput(result.settings.showFrom), showUntil: toShopInput(result.settings.showUntil) });
        setVersion((count) => count + 1);
        setBaseline(null);
      }
    });
  };

  const blankItem = () => Object.fromEntries((list?.fields ?? []).map((field) => [field.key, ""]));

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <form ref={formRef} onSubmit={submit} noValidate className="flex min-w-0 flex-col gap-6">
      <p className="text-sm text-cream/75">{spec.intro}</p>

      {spec.fields.length ? (
        <Panel title="Wording" className="rounded-[6px]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {spec.fields.map((field) => (
              <FieldInput
                key={field.key}
                spec={field}
                path={`fields.${field.key}`}
                value={fields[field.key] ?? ""}
                error={errors[`fields.${field.key}`]}
                version={version}
                onChange={(value) => setFields({ ...fields, [field.key]: value })}
                focus={fields[`${field.key}Focus`]}
                onFocusChange={hasFocus(field) ? (value) => setFields({ ...fields, [`${field.key}Focus`]: value }) : undefined}
              />
            ))}
          </div>
        </Panel>
      ) : null}

      {spec.products && pick ? (
        <Panel title="Products" className="rounded-[6px]">
          <ProductsEditor spec={spec.products} value={pick} onChange={setPick} products={products} categories={categories} errors={errors} />
        </Panel>
      ) : null}

      {list ? (
        <Panel title={`${list.title} (${items.length})`} className="rounded-[6px]">
          {list.hint ? <p className="mb-3 text-sm text-cream/75">{list.hint}</p> : null}
          <ol className="flex flex-col gap-3">
            {items.map((item, index) => (
              <li key={item._key} className="rounded-[4px] border border-line bg-ground/40 p-3 sm:p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gold">
                    {list.item[0].toUpperCase() + list.item.slice(1)} {index + 1}
                  </h3>
                  <span className="flex items-center gap-1">
                    <MoveButtons first={index === 0} last={index === items.length - 1} label={`${list.item} ${index + 1}`} onMove={(direction) => setItems(move(items, index, direction))} />
                    <button
                      type="button"
                      disabled={items.length <= list.min}
                      onClick={() => setItems(items.filter((entry) => entry._key !== item._key))}
                      className="flex min-h-9 items-center gap-1.5 px-2 text-sm text-cream/70 hover:text-saffron disabled:opacity-30"
                    >
                      <Icon name="trash" className="size-4" />
                      Remove
                    </button>
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {list.fields.map((field) => (
                    <FieldInput
                      key={field.key}
                      spec={field}
                      path={`items.${index}.${field.key}`}
                      value={item[field.key] ?? ""}
                      error={errors[`items.${index}.${field.key}`]}
                      version={version}
                      onChange={(value) => setItems(items.map((entry) => (entry._key === item._key ? { ...entry, [field.key]: value } : entry)))}
                      focus={item[`${field.key}Focus`]}
                      onFocusChange={hasFocus(field) ? (value) => setItems(items.map((entry) => (entry._key === item._key ? { ...entry, [`${field.key}Focus`]: value } : entry))) : undefined}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ol>
          {errors.items ? <p className="mt-2 text-sm text-saffron">{errors.items}</p> : null}
          <button type="button" disabled={items.length >= list.max} onClick={() => setItems([...items, ...withKeys([blankItem()])])} className={cn(outlineButtonClass, "mt-3")}>
            <Icon name="plus" className="size-4" />
            Add {/^[aeiou]/.test(list.item) ? "an" : "a"} {list.item}
          </button>
          {items.length >= list.max ? <p className="mt-1 text-xs text-cream/65">Up to {list.max}.</p> : null}
        </Panel>
      ) : null}

      <Panel title="Name and schedule" className="rounded-[6px]">
        <SettingsPanel isOriginal={isOriginal} value={settings} onChange={setSettings} errors={errors} />
      </Panel>

      <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t border-line bg-ground/95 px-1 py-3 backdrop-blur">
        <button type="submit" disabled={pending} aria-busy={pending || undefined} className={primaryButtonClass}>
          {pending ? "Saving…" : "Save section"}
        </button>
        <button type="button" onClick={() => setPreviewOpen(true)} className={cn(outlineButtonClass, "xl:hidden")}>
          Preview
        </button>
        <button
          type="button"
          onClick={() => {
            load(defaults);
            setState({ ok: true, message: "The original wording is back in the form. Save to use it." });
          }}
          className="min-h-11 px-2 text-sm text-cream/75 underline underline-offset-4 hover:text-gold"
        >
          Restore the original
        </button>
        <div className="min-w-0 flex-1">
          <FormMessage state={state} />
          {state ? null : <p className="hidden text-xs text-cream/60 sm:block">{saveShortcutHint}</p>}
        </div>
      </div>
    </form>
    <SectionPreview sectionId={sectionId} version={previewVersion} open={previewOpen} onClose={() => setPreviewOpen(false)} />
    </div>
  );
}
