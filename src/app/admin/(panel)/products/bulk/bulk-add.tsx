"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { PhotoBatch } from "./photo-batch";
import { SpreadsheetImport } from "./spreadsheet-import";

export type CategoryOption = { id: string; slug: string; name: string; label: string };

/** The two ways in: a batch of photos, or a spreadsheet (with its photos). */
export function BulkAdd({ categories }: { categories: CategoryOption[] }) {
  const [mode, setMode] = useState<"photos" | "sheet">("photos");
  const tab = (key: typeof mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === key}
      aria-controls={`bulk-${key}`}
      id={`bulk-tab-${key}`}
      onClick={() => setMode(key)}
      className={cn("min-h-10 rounded-full border px-4 text-sm", mode === key ? "border-gold bg-gold font-semibold text-ground" : "border-line text-cream/85 hover:border-gold")}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="How to add" className="flex flex-wrap gap-2">
        {tab("photos", "From photos")}
        {tab("sheet", "From a spreadsheet")}
      </div>
      <div role="tabpanel" id={`bulk-${mode}`} aria-labelledby={`bulk-tab-${mode}`}>
        {mode === "photos" ? <PhotoBatch categories={categories} /> : <SpreadsheetImport categories={categories} />}
      </div>
    </div>
  );
}
