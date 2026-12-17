"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { photoGuides } from "@/lib/photo-guides";
import { useEditorGuard } from "../../editor-guard";
import { shrinkPhoto } from "../../photo-resize";
import { inputClass, outlineButtonClass, primaryButtonClass } from "../../ui";
import { addDraftPhoto, createDraftFromPhoto } from "./actions";
import type { CategoryOption } from "./bulk-add";
import { UploadProgress, type Step } from "./progress";

const MAX_PHOTOS = 200;

/** "ganesha-brass_2.jpg" → "ganesha-brass": photos named alike (…-1, …-2, … (3)) are one piece. */
export function groupName(fileName: string) {
  const base = fileName.replace(/\.[^.]+$/, "").trim();
  return base.replace(/(?:[\s_-]+\(?\d{1,2}\)?|\s*\(\d{1,2}\))$/, "").trim() || base;
}

/** "ganesha-brass" → "Ganesha Brass"; camera names (IMG_2041) become "New piece". */
export function pieceName(fileName: string) {
  const base = groupName(fileName);
  if (/^(img|dsc|dscn|pxl|photo|image|whatsapp image|screenshot)(?![a-z])[\s_\-\d.:at]*$/i.test(base) || /^[\d\s_.-]+$/.test(base)) return "New piece";
  const words = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  const name = words === words.toLowerCase() ? words.replace(/\b\p{L}/gu, (letter) => letter.toUpperCase()) : words;
  return name.slice(0, 120);
}

type Group = { key: string; name: string; files: File[] };

/** Drop photos in: each becomes a draft product (or one per group of alike names). */
export function PhotoBatch({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [together, setTogether] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Leaving mid-upload stops it, so ask first.
  useEditorGuard({ dirty: running });

  const choose = (list: FileList | null) => {
    const photos = [...(list ?? [])].filter((file) => file.type.startsWith("image/"));
    setNotice(photos.length > MAX_PHOTOS ? `Up to ${MAX_PHOTOS} photos at a time; the first ${MAX_PHOTOS} are ready.` : null);
    setFiles(photos.slice(0, MAX_PHOTOS));
    setSteps([]);
  };

  const groups: Group[] = [];
  for (const file of files) {
    const key = together ? groupName(file.name).toLowerCase() : `${file.name}-${groups.length}`;
    const found = together ? groups.find((group) => group.key === key) : undefined;
    if (found) found.files.push(file);
    else groups.push({ key, name: pieceName(file.name), files: [file] });
  }

  const start = async () => {
    if (!categoryId || files.length === 0) return;
    setRunning(true);
    const all: Step[] = groups.flatMap((group) => group.files.map((file, index) => ({ key: `${group.key}:${index}:${file.name}`, label: `${file.name} → ${group.name}${index ? " (extra photo)" : ""}`, status: "waiting" as const })));
    setSteps(all);
    const update = (key: string, change: Partial<Step>) => setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...change } : step)));

    for (const group of groups) {
      let productId: string | undefined;
      for (const [index, file] of group.files.entries()) {
        const key = `${group.key}:${index}:${file.name}`;
        update(key, { status: "working" });
        if (index > 0 && !productId) {
          update(key, { status: "failed", message: "Skipped: the first photo didn’t work." });
          continue;
        }
        try {
          const photo = await shrinkPhoto(file, photoGuides.product.maxSide);
          const formData = new FormData();
          formData.set("photo", photo);
          if (index === 0) {
            formData.set("name", group.name);
            formData.set("categoryId", categoryId);
          }
          const result = index === 0 ? await createDraftFromPhoto(formData) : await addDraftPhoto(productId!, formData);
          if (result.ok) productId = result.id;
          update(key, result.ok ? { status: "done" } : { status: "failed", message: result.message });
        } catch {
          update(key, { status: "failed", message: "Couldn’t reach the server. Try this one again." });
        }
      }
    }
    setRunning(false);
    setFiles([]);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-cream/75">
        Each photo becomes a draft piece named after the file, so name photos like <span className="text-cream">lord-ganesha.jpg</span> before uploading. {photoGuides.product.size} square photos work best; large photos are made smaller automatically.
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm text-cream">
          Category for these pieces
          <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} disabled={running} className={inputClass}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <span className="text-xs text-cream/65">You can change each piece’s category in the drafts below.</span>
        </label>
        <label className="flex items-start gap-3 self-center text-sm text-cream">
          <input type="checkbox" checked={together} onChange={(event) => setTogether(event.target.checked)} disabled={running} className="mt-1 size-4 accent-gold" />
          <span>
            Photos named alike are one piece
            <span className="block text-xs text-cream/65">ganesha-1.jpg and ganesha-2.jpg become one piece with two photos.</span>
          </span>
        </label>
      </div>

      <label
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!running) choose(event.dataTransfer.files);
        }}
        className={cn(
          "flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-[6px] border-2 border-dashed px-4 py-6 text-center text-sm",
          dragging ? "border-gold bg-gold/10" : "border-line hover:border-gold",
          running && "pointer-events-none opacity-60",
        )}
      >
        <span className="font-semibold text-cream">Drop photos here, or click to choose</span>
        <span className="text-xs text-cream/65">Up to {MAX_PHOTOS} at a time.</span>
        <input type="file" accept="image/*" multiple className="sr-only" disabled={running} onChange={(event) => choose(event.target.files)} />
      </label>
      {notice ? <p className="text-sm text-saffron">{notice}</p> : null}

      {files.length && !running ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={start} disabled={!categoryId} className={primaryButtonClass}>
            Upload {files.length} photo{files.length === 1 ? "" : "s"} as {groups.length} piece{groups.length === 1 ? "" : "s"}
          </button>
          <button type="button" onClick={() => choose(null)} className={outlineButtonClass}>
            Clear
          </button>
        </div>
      ) : null}

      <UploadProgress steps={steps} noun={["photo", "photos"]} />
    </div>
  );
}
