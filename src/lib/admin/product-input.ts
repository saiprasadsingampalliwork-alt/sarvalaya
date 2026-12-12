import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ONE_SIZE } from "@/lib/variants";

/**
 * Checking what staff type for a product: its sizes, prices and a unique web address. Shared by
 * the product form, the bulk drafts table and the spreadsheet import.
 */

export const rupees = (label: string) =>
  z
    .string()
    .trim()
    .transform((value) => value.replace(/[₹,\s]/g, ""))
    .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, `Enter the ${label} in rupees, e.g. 2499.`))
    .transform((value) => Math.round(Number(value) * 100));

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

/** One row of the Sizes table, as the form sends it. */
export const sizeSchema = z
  .object({
    id: z.string().max(40).default(""),
    sizeLabel: z.string().trim().max(40, "Keep the size short, e.g. 8 inch."),
    price: rupees("price"),
    mrp: z.union([z.literal("").transform(() => null), rupees("MRP")]),
    stock: z.coerce.number({ error: "Enter the stock." }).int("Whole pieces only.").min(0, "Stock can’t be below 0.").max(100_000),
    weight: z.union([z.literal("").transform(() => null), z.coerce.number().int("Whole grams only.").min(1, "More than 0 g, or leave it empty.").max(1_000_000)]),
  })
  .refine((value) => value.price > 0, { path: ["price"], message: "More than ₹0." })
  .refine((value) => value.mrp === null || value.mrp >= value.price, { path: ["mrp"], message: "Can’t be lower than the price." });

export type SizeRow = { id: string; sizeLabel: string; price: string; mrp: string; stock: string; weight: string };

/** Reads the Sizes table: errors are keyed "size-<row>-<field>", or "sizes" for the whole table. */
export function parseSizes(json: string) {
  const errors: Record<string, string> = {};
  let rows: unknown;
  try {
    rows = JSON.parse(json || "[]");
  } catch {
    rows = [];
  }
  if (!Array.isArray(rows) || rows.length === 0) return { errors: { sizes: "Add at least one size with its price and stock." }, sizes: [] };
  if (rows.length > 30) return { errors: { sizes: "Up to 30 sizes per piece." }, sizes: [] };

  const sizes: z.infer<typeof sizeSchema>[] = [];
  rows.forEach((row, index) => {
    const parsed = sizeSchema.safeParse(row);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) errors[`size-${index}-${String(issue.path[0])}`] ??= issue.message;
      return;
    }
    sizes.push(parsed.data);
  });
  // A single size may stay unnamed; with several, each needs its own name. Checked on what was
  // typed, so these show together with any other mistakes.
  const labels = rows.map((row) => String((row as { sizeLabel?: unknown })?.sizeLabel ?? "").trim());
  const seen = new Set<string>();
  labels.forEach((label, index) => {
    if (!label && rows.length > 1) errors[`size-${index}-sizeLabel`] ??= "Name this size, e.g. 8 inch.";
    if (label && seen.has(label.toLowerCase())) errors[`size-${index}-sizeLabel`] ??= "Two sizes have the same name.";
    seen.add(label.toLowerCase());
  });
  if (Object.keys(errors).length) return { errors, sizes: [] };
  if (sizes.length === 1 && !sizes[0].sizeLabel) sizes[0].sizeLabel = ONE_SIZE;
  return { errors, sizes };
}

/** "Lord Ganesha (Large)" → "lord-ganesha-large", made unique with a number if needed. */
export async function uniqueSlug(name: string, exceptId?: string) {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "piece";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await prisma.product.findFirst({ where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) }, select: { id: true } });
    if (!taken) return slug;
  }
}
