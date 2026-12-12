"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Gallery } from "@/components/product/gallery";
import { formatINR } from "@/lib/format-inr";
import { cn } from "@/lib/cn";

/**
 * The size a customer has picked on a product page. The price, stock line, photos and the
 * purchase form all follow it. A piece in one size never shows a picker.
 */
export type SizeOption = {
  id: string;
  label: string;
  pricePaise: number;
  mrpPaise: number | null;
  stock: number;
  weightGrams: number | null;
};

type SizeContextValue = { sizes: SizeOption[]; selected: SizeOption; select: (id: string) => void };

const SizeContext = createContext<SizeContextValue | null>(null);

export function SizeProvider({ sizes, children }: { sizes: SizeOption[]; children: ReactNode }) {
  // Start on the first size in stock, so the first price people see is one they can buy.
  const [selectedId, setSelectedId] = useState(() => (sizes.find((size) => size.stock > 0) ?? sizes[0]).id);
  const selected = sizes.find((size) => size.id === selectedId) ?? sizes[0];
  return <SizeContext value={{ sizes, selected, select: setSelectedId }}>{children}</SizeContext>;
}

export function useSize() {
  const value = useContext(SizeContext);
  if (!value) throw new Error("useSize needs a SizeProvider");
  return value;
}

/** The picked size's photos first, then the photos of the piece in general. */
export function SizedGallery({ images, name }: { images: { url: string; alt: string; variantId: string | null; focus: string | null }[]; name: string }) {
  const { selected } = useSize();
  const own = images.filter((image) => image.variantId === selected.id);
  const general = images.filter((image) => !image.variantId);
  const shown = own.length + general.length > 0 ? [...own, ...general] : images;
  // Back to the first photo whenever the size changes.
  return <Gallery key={own.length ? selected.id : "general"} images={shown.map(({ url, alt, focus }) => ({ url, alt, focus }))} name={name} />;
}

/** Price, MRP saving and stock line for the picked size. */
export function SizedPrice({ lowStockThreshold }: { lowStockThreshold: number }) {
  const { selected } = useSize();
  const { pricePaise, mrpPaise, stock } = selected;
  const showMrp = mrpPaise != null && mrpPaise > pricePaise;
  const low = stock > 0 && stock <= lowStockThreshold;
  return (
    <>
      <p className="mt-4 flex flex-wrap items-baseline gap-3" aria-live="polite">
        <span className="font-serif text-4xl font-bold text-gold">{formatINR(pricePaise)}</span>
        {showMrp ? (
          <>
            <span className="text-lg text-cream/80 line-through">{formatINR(mrpPaise)}</span>
            <span className="border border-gold/60 px-2 py-0.5 text-sm font-semibold text-gold">
              Save {formatINR(mrpPaise - pricePaise)} ({Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100)}% off)
            </span>
          </>
        ) : null}
      </p>
      <p className={cn("mt-3 text-base font-semibold", stock <= 0 ? "text-cream/80" : low ? "theme-accent" : "text-gold")}>
        {stock <= 0 ? "Sold out" : low ? "Low stock" : "In stock"}
      </p>
    </>
  );
}

/** Size chips; each shows its price when sizes differ in price. */
export function SizePicker() {
  const { sizes, selected, select } = useSize();
  if (sizes.length < 2) return null;
  const pricesDiffer = new Set(sizes.map((size) => size.pricePaise)).size > 1;
  return (
    <fieldset className="mt-6">
      <legend className="mb-2.5 text-sm text-cream">
        Size: <span className="font-semibold">{selected.label}</span>
        {selected.weightGrams ? <span className="text-cream/70"> · about {formatWeight(selected.weightGrams)}</span> : null}
      </legend>
      <div className="flex flex-wrap gap-2">
        {sizes.map((size) => (
          <label
            key={size.id}
            className={cn(
              "flex min-h-11 cursor-pointer flex-col items-center justify-center rounded-[2px] border px-4 py-1.5 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold",
              size.id === selected.id ? "border-gold bg-gold/15 text-cream" : "border-line text-cream/85 hover:border-gold",
              size.stock <= 0 && "opacity-60",
            )}
          >
            <input type="radio" name="size-choice" value={size.id} checked={size.id === selected.id} onChange={() => select(size.id)} className="sr-only" />
            <span className={cn("text-sm font-semibold", size.stock <= 0 && "line-through")}>{size.label}</span>
            {pricesDiffer ? <span className="text-xs text-cream/70">{formatINR(size.pricePaise)}</span> : null}
            {size.stock <= 0 ? <span className="sr-only"> (sold out)</span> : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function formatWeight(grams: number) {
  return grams >= 1000 ? `${(grams / 1000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} kg` : `${grams} g`;
}
