"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { csvRecords } from "@/lib/csv";
import { photoGuides } from "@/lib/photo-guides";
import { useEditorGuard } from "../../editor-guard";
import { shrinkPhoto } from "../../photo-resize";
import { inputClass, outlineButtonClass, primaryButtonClass } from "../../ui";
import { addDraftPhoto, importDraft } from "./actions";
import type { CategoryOption } from "./bulk-add";
import { UploadProgress, type Step } from "./progress";
import { planImport, sheetColumns, templateCsv, type PlannedPiece } from "./sheet-plan";

const MAX_PIECES = 300;

/** A spreadsheet of pieces (and their photos) → drafts. */
export function SpreadsheetImport({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const [sheet, setSheet] = useState<{ name: string; columns: string[]; records: Record<string, string>[] } | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [readError, setReadError] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [running, setRunning] = useState(false);
  useEditorGuard({ dirty: running });

  const plan = sheet ? planImport(sheet.records, sheet.columns, categories, photos) : null;
  const ready = plan?.pieces.filter((piece) => piece.problems.length === 0) ?? [];
  const tooMany = ready.length > MAX_PIECES;

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([templateCsv(categories)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "sarvalaya-products-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const readSheet = async (file: File | undefined) => {
    setSteps([]);
    setReadError(null);
    if (!file) return setSheet(null);
    if (/\.(xlsx?|numbers|ods)$/i.test(file.name)) {
      setSheet(null);
      return setReadError("Save the sheet as CSV first (File → Save As / Download → CSV), then choose that file.");
    }
    const text = await file.text();
    const { columns, records } = csvRecords(text);
    if (records.length === 0) {
      setSheet(null);
      return setReadError("This file has no rows under the header.");
    }
    setSheet({ name: file.name, columns, records });
  };

  const start = async () => {
    const pieces = ready.slice(0, MAX_PIECES);
    setRunning(true);
    setSteps(pieces.map((piece) => ({ key: piece.key, label: `${piece.name}${piece.sizes.length > 1 ? ` (${piece.sizes.length} sizes)` : ""}${piece.photos.length ? `, ${piece.photos.length} photo${piece.photos.length === 1 ? "" : "s"}` : ""}`, status: "waiting" })));
    const update = (key: string, change: Partial<Step>) => setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...change } : step)));

    for (const piece of pieces) {
      update(piece.key, { status: "working" });
      try {
        const result = await importDraft(JSON.stringify(toPayload(piece)));
        if (!result.ok || !result.id) {
          update(piece.key, { status: "failed", message: result.message });
          continue;
        }
        const failedPhotos: string[] = [];
        for (const file of piece.photos) {
          const formData = new FormData();
          formData.set("photo", await shrinkPhoto(file, photoGuides.product.maxSide));
          const added = await addDraftPhoto(result.id, formData).catch(() => ({ ok: false, message: "" }));
          if (!added.ok) failedPhotos.push(file.name);
        }
        update(piece.key, failedPhotos.length ? { status: "failed", message: `Added, but ${failedPhotos.join(", ")} didn’t upload. Add it with Edit.` } : { status: "done" });
      } catch {
        update(piece.key, { status: "failed", message: "Couldn’t reach the server. Try this one again." });
      }
    }
    setRunning(false);
    setSheet(null);
    setPhotos([]);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 text-sm text-cream/75">
        <p>
          Fill in one row per piece in Excel or Google Sheets and save it as CSV. For a piece in several sizes, add a row per size with the same name. List photo file names in the photos column (separate several with |), then choose those photos below.
        </p>
        <p className="text-xs text-cream/65">
          Columns: {sheetColumns.join(", ")}. Category can be the name shown in Categories, e.g. “{categories[0]?.name ?? "Brass Idols"}”. Prices are in rupees.
        </p>
        <button type="button" onClick={downloadTemplate} className={cn(outlineButtonClass, "self-start")}>
          Download the template
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm text-cream">
          The spreadsheet (CSV)
          <input type="file" accept=".csv,text/csv" disabled={running} onChange={(event) => readSheet(event.target.files?.[0])} className={cn(inputClass, "py-2 text-sm")} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm text-cream">
          Its photos (optional)
          <input type="file" accept="image/*" multiple disabled={running} onChange={(event) => setPhotos([...(event.target.files ?? [])])} className={cn(inputClass, "py-2 text-sm")} />
          <span className="text-xs text-cream/65">{photos.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"} chosen.` : "Choose all the photos the sheet names, in one go."}</span>
        </label>
      </div>
      {readError ? <p className="text-sm text-saffron">{readError}</p> : null}

      {plan && !running && steps.length === 0 ? (
        <div className="flex flex-col gap-3">
          {plan.sheetProblems.map((problem) => (
            <p key={problem} className="text-sm text-saffron">
              {problem}
            </p>
          ))}
          {plan.pieces.length ? (
            <>
              <p className="text-sm text-cream">
                {sheet?.name}: {plan.pieces.length} piece{plan.pieces.length === 1 ? "" : "s"} from {sheet?.records.length} row{sheet?.records.length === 1 ? "" : "s"}.{" "}
                {ready.length === plan.pieces.length ? "All look right." : `${plan.pieces.length - ready.length} need fixing in the sheet and will be skipped.`}
              </p>
              <div className="max-h-96 overflow-auto rounded-[4px] border border-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-band text-xs text-cream/70">
                    <tr>
                      <th className="px-3 py-2 font-medium">Piece</th>
                      <th className="px-3 py-2 font-medium">Category</th>
                      <th className="px-3 py-2 font-medium">Sizes and prices</th>
                      <th className="px-3 py-2 font-medium">Photos</th>
                      <th className="px-3 py-2 font-medium">Check</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.pieces.map((piece) => (
                      <tr key={piece.key} className="border-t border-line align-top">
                        <td className="px-3 py-2 text-cream">{piece.name || "—"}</td>
                        <td className="px-3 py-2 text-cream/80">{piece.categoryLabel || "—"}</td>
                        <td className="px-3 py-2 text-cream/80">{piece.sizes.map((size) => `${size.sizeLabel ? `${size.sizeLabel}: ` : ""}₹${size.price || "?"}`).join(", ")}</td>
                        <td className="px-3 py-2 text-cream/80">
                          {piece.photos.length}
                          {piece.missingPhotos.length ? <span className="block text-xs text-saffron">Not chosen: {piece.missingPhotos.join(", ")}</span> : null}
                        </td>
                        <td className={cn("px-3 py-2 text-xs", piece.problems.length ? "text-saffron" : "text-gold")}>
                          {piece.problems.length ? piece.problems.map((problem) => <span key={problem} className="block">{problem}</span>) : "Ready"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {tooMany ? <p className="text-sm text-saffron">Up to {MAX_PIECES} pieces at a time; the first {MAX_PIECES} will be added. Import the rest afterwards.</p> : null}
              <button type="button" disabled={ready.length === 0} onClick={start} className={cn(primaryButtonClass, "self-start")}>
                Add {Math.min(ready.length, MAX_PIECES)} piece{ready.length === 1 ? "" : "s"} as drafts
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      <UploadProgress steps={steps} noun={["piece", "pieces"]} />
    </div>
  );
}

function toPayload(piece: PlannedPiece) {
  return {
    name: piece.name,
    categoryId: piece.categoryId,
    description: piece.description,
    deity: piece.deity,
    material: piece.material,
    badge: piece.badge,
    sizes: piece.sizes.map((size) => ({ sizeLabel: size.sizeLabel, price: size.price, mrp: size.mrp, stock: size.stock, weight: size.weight })),
  };
}
