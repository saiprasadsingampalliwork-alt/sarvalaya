import { toCsv } from "@/lib/csv";
import type { CategoryOption } from "./bulk-add";

/** The spreadsheet's columns, in the template's order. */
export const sheetColumns = ["name", "category", "description", "deity", "material", "badge", "size", "price", "mrp", "stock", "weight_g", "photos"] as const;

/** A template with two example pieces: the second has two sizes (one row each). */
export function templateCsv(categories: CategoryOption[]) {
  const first = categories[0]?.name ?? "Brass Idols";
  return toCsv([
    [...sheetColumns],
    ["Lord Ganesha (Seated)", first, "Hand-finished brass Ganesha for the home mandir.", "Ganesha", "Brass", "", "", "2499", "2999", "5", "850", "ganesha-1.jpg|ganesha-2.jpg"],
    ["Lakshmi Diya", first, "Brass diya with a Lakshmi motif.", "Lakshmi", "Brass", "New", "4 inch", "699", "", "12", "200", "lakshmi-diya.jpg"],
    ["Lakshmi Diya", first, "", "", "", "", "6 inch", "999", "1199", "8", "320", ""],
  ]);
}

export type PlannedSize = { sizeLabel: string; price: string; mrp: string; stock: string; weight: string };
export type PlannedPiece = {
  key: string;
  name: string;
  categoryId: string;
  categoryLabel: string;
  description: string;
  deity: string;
  material: string;
  badge: string;
  sizes: PlannedSize[];
  /** Photos named in the sheet that were found among the chosen photos, in order. */
  photos: File[];
  missingPhotos: string[];
  /** The spreadsheet lines (counting the header as line 1) this piece came from. */
  lines: number[];
  problems: string[];
};

const money = /^\d+(\.\d{1,2})?$/;
const cleanMoney = (value: string) => value.replace(/[₹,\s]/g, "");

/** Turns the sheet's rows into pieces (rows with the same name are sizes of one piece) and checks them. */
export function planImport(records: Record<string, string>[], columns: string[], categories: CategoryOption[], photos: File[]) {
  const sheetProblems: string[] = [];
  for (const required of ["name", "category", "price"]) {
    if (!columns.includes(required)) sheetProblems.push(`The sheet needs a “${required}” column. Start from the template.`);
  }
  if (sheetProblems.length) return { pieces: [] as PlannedPiece[], sheetProblems };

  const findCategory = (value: string) => {
    const wanted = value.trim().toLowerCase().replace(/\s*[›>]\s*/g, " › ");
    return categories.find((category) => [category.slug, category.name, category.label.replace(/ \(switched off\)$/, "")].some((option) => option.toLowerCase() === wanted));
  };
  const photosByName = new Map(photos.map((file) => [file.name.toLowerCase(), file]));
  // Photos are often made smaller before choosing them, which can change the extension.
  const photosByBase = new Map(photos.map((file) => [file.name.toLowerCase().replace(/\.[^.]+$/, ""), file]));

  const pieces: PlannedPiece[] = [];
  records.forEach((record, index) => {
    const line = index + 2;
    const name = (record.name ?? "").trim();
    const key = name.toLowerCase().replace(/\s+/g, " ");
    let piece = pieces.find((candidate) => candidate.key === key && key !== "");
    if (!piece) {
      const category = findCategory(record.category ?? "");
      piece = {
        key: key || `line-${line}`,
        name,
        categoryId: category?.id ?? "",
        categoryLabel: category?.label ?? record.category ?? "",
        description: record.description ?? "",
        deity: record.deity ?? "",
        material: record.material ?? "",
        badge: record.badge ?? "",
        sizes: [],
        photos: [],
        missingPhotos: [],
        lines: [],
        problems: [],
      };
      if (name.length < 2) piece.problems.push(`Line ${line}: no name.`);
      else if (name.length > 120) piece.problems.push(`Line ${line}: the name is over 120 letters.`);
      if (!category) piece.problems.push(record.category ? `Line ${line}: no category called “${record.category}”.` : `Line ${line}: no category.`);
      pieces.push(piece);
    }
    piece.lines.push(line);

    const price = cleanMoney(record.price ?? "");
    const mrp = cleanMoney(record.mrp ?? "");
    const stock = (record.stock ?? "").trim() || "0";
    const weight = (record.weight_g ?? record.weight ?? "").replace(/\s*g$/i, "").trim();
    if (!money.test(price) || Number(price) <= 0) piece.problems.push(`Line ${line}: the price should be a number above 0, e.g. 2499.`);
    if (mrp && (!money.test(mrp) || Number(mrp) < Number(price))) piece.problems.push(`Line ${line}: the MRP should be a number no lower than the price.`);
    if (!/^\d+$/.test(stock)) piece.problems.push(`Line ${line}: the stock should be a whole number.`);
    if (weight && !/^\d+$/.test(weight)) piece.problems.push(`Line ${line}: the weight should be whole grams.`);
    piece.sizes.push({ sizeLabel: (record.size ?? "").trim(), price, mrp, stock, weight });

    for (const photoName of (record.photos ?? "").split(/[|;]/).map((value) => value.trim()).filter(Boolean)) {
      const file = photosByName.get(photoName.toLowerCase()) ?? photosByBase.get(photoName.toLowerCase().replace(/\.[^.]+$/, ""));
      if (file && !piece.photos.includes(file)) piece.photos.push(file);
      else if (!file) piece.missingPhotos.push(photoName);
    }
  });

  for (const piece of pieces) {
    if (piece.sizes.length > 30) piece.problems.push("Up to 30 sizes per piece.");
    if (piece.sizes.length > 1) {
      const labels = piece.sizes.map((size) => size.sizeLabel.toLowerCase());
      if (labels.some((label) => !label)) piece.problems.push(`Lines ${piece.lines.join(", ")}: with several sizes, each row needs a size, e.g. 8 inch.`);
      else if (new Set(labels).size !== labels.length) piece.problems.push(`Lines ${piece.lines.join(", ")}: two rows have the same size.`);
    }
  }
  return { pieces, sheetProblems };
}
