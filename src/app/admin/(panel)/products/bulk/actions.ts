"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/lib/catalog";
import { optionalText, parseSizes, rupees, uniqueSlug } from "@/lib/admin/product-input";
import { requireSection } from "@/lib/admin/session";
import { UploadError, photoFrom, removePhoto, storePhoto } from "@/lib/admin/upload";
import { prisma } from "@/lib/prisma";
import { ONE_SIZE, syncProductSummary } from "@/lib/variants";

/**
 * Adding many products at once. Each upload or spreadsheet row becomes a draft: a hidden product
 * that staff finish in the drafts table (price, stock, description) and then publish.
 */

export type BulkResult = { ok: boolean; message: string; id?: string };

function refreshDrafts() {
  revalidatePath("/admin/products/bulk");
  revalidatePath("/admin/products");
}

/** The photo sent as "photo", checked like every other upload. */
async function uploadedPhoto(formData: FormData) {
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return null;
  const single = new FormData();
  single.set("photo", file);
  return storePhoto(photoFrom(single)!, "products");
}

async function categoryExists(id: string) {
  return Boolean(id && (await prisma.category.findUnique({ where: { id }, select: { id: true } })));
}

/** One photo → one draft product, named from the photo's file name. */
export async function createDraftFromPhoto(formData: FormData): Promise<BulkResult> {
  await requireSection("products");
  const name = String(formData.get("name") ?? "").trim().slice(0, 120) || "New piece";
  const categoryId = String(formData.get("categoryId") ?? "");
  if (!(await categoryExists(categoryId))) return { ok: false, message: "Choose a category first." };

  let url: string | null;
  try {
    url = await uploadedPhoto(formData);
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message };
    throw error;
  }
  if (!url) return { ok: false, message: "The photo didn’t arrive. Try again." };

  const slug = await uniqueSlug(name);
  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        slug,
        name,
        description: "",
        categoryId,
        pricePaise: 0,
        stock: 0,
        isActive: false,
        isDraft: true,
        variants: { create: [{ sizeLabel: ONE_SIZE, pricePaise: 0, stock: 0 }] },
        images: { create: [{ url, alt: name, sortOrder: 0 }] },
      },
      select: { id: true },
    });
    await syncProductSummary(tx, created.id);
    return created;
  });
  refreshDrafts();
  return { ok: true, message: "Added", id: product.id };
}

/** Another photo for a draft (photos named alike, or matched from the spreadsheet). */
export async function addDraftPhoto(productId: string, formData: FormData): Promise<BulkResult> {
  await requireSection("products");
  const product = await prisma.product.findFirst({ where: { id: productId, isDraft: true }, select: { name: true, _count: { select: { images: true } } } });
  if (!product) return { ok: false, message: "This draft no longer exists." };
  let url: string | null;
  try {
    url = await uploadedPhoto(formData);
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message };
    throw error;
  }
  if (!url) return { ok: false, message: "The photo didn’t arrive. Try again." };
  await prisma.productImage.create({ data: { productId, url, alt: product.name, sortOrder: product._count.images } });
  refreshDrafts();
  return { ok: true, message: "Added", id: productId };
}

const importSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120, "Keep the name under 120 letters."),
  categoryId: z.string().min(1, "Choose a category.").max(40),
  description: z.string().trim().max(4000, "Keep the description under 4000 letters."),
  deity: optionalText(60),
  material: optionalText(60),
  badge: optionalText(30),
});

/** One product from the spreadsheet (its rows become its sizes), saved as a draft. */
export async function importDraft(json: string): Promise<BulkResult> {
  await requireSection("products");
  let raw: { sizes?: unknown } & Record<string, unknown>;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, message: "This row couldn’t be read." };
  }
  const parsed = importSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check this row." };
  const sizes = parseSizes(JSON.stringify(raw.sizes ?? []));
  const sizeError = Object.values(sizes.errors)[0];
  if (sizeError) return { ok: false, message: sizeError };
  if (!(await categoryExists(parsed.data.categoryId))) return { ok: false, message: "That category no longer exists." };

  const data = parsed.data;
  const slug = await uniqueSlug(data.name);
  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        ...data,
        slug,
        pricePaise: sizes.sizes[0].price,
        stock: 0,
        isActive: false,
        isDraft: true,
        variants: {
          create: sizes.sizes.map((size, sortOrder) => ({
            sizeLabel: size.sizeLabel,
            pricePaise: size.price,
            mrpPaise: size.mrp,
            stock: size.stock,
            weightGrams: size.weight,
            sortOrder,
          })),
        },
      },
      select: { id: true },
    });
    await syncProductSummary(tx, created.id);
    return created;
  });
  refreshDrafts();
  return { ok: true, message: "Added", id: product.id };
}

// ---------------------------------------------------------------------------------------------
// The drafts table

const money = (label: string) => z.union([z.literal("").transform(() => null), rupees(label)]);

const draftRowSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(2, "Enter a name.").max(120),
  categoryId: z.string().min(1, "Choose a category.").max(40),
  description: z.string().trim().max(4000),
  deity: optionalText(60),
  material: optionalText(60),
  // Only for drafts with one size; drafts with several are priced in the full editor.
  price: money("price").optional(),
  mrp: money("MRP").optional(),
  stock: z.union([z.literal("").transform(() => null), z.coerce.number().int("Whole pieces only.").min(0, "Stock can’t be below 0.").max(100_000)]).optional(),
});

export type DraftRowInput = { id: string; name: string; categoryId: string; description: string; deity: string; material: string; price?: string; mrp?: string; stock?: string };
export type DraftsResult = { ok: boolean; message: string; errors?: Record<string, Record<string, string>> };

/** Saves the drafts table. With `publish`, those drafts also go on the shop if they're complete. */
export async function saveDrafts(rows: DraftRowInput[], publish: string[] = []): Promise<DraftsResult> {
  await requireSection("products");
  if (!Array.isArray(rows) || rows.length > 500) return { ok: false, message: "Too many rows at once." };
  const errors: Record<string, Record<string, string>> = {};
  const fail = (id: string, field: string, message: string) => ((errors[id] ??= {})[field] ??= message);

  const parsedRows = rows.flatMap((row) => {
    const parsed = draftRowSchema.safeParse(row);
    if (parsed.success) return [parsed.data];
    for (const issue of parsed.error.issues) fail(String(row?.id), String(issue.path[0]), issue.message);
    return [];
  });
  const drafts = await prisma.product.findMany({
    where: { id: { in: parsedRows.map((row) => row.id) }, isDraft: true },
    select: { id: true, _count: { select: { images: true } }, variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, pricePaise: true, mrpPaise: true } } },
  });
  const byId = new Map(drafts.map((draft) => [draft.id, draft]));
  const categories = new Set((await prisma.category.findMany({ where: { id: { in: parsedRows.map((row) => row.categoryId) } }, select: { id: true } })).map((category) => category.id));
  const toPublish = new Set(publish);

  for (const row of parsedRows) {
    const draft = byId.get(row.id);
    if (!draft) {
      fail(row.id, "name", "This draft no longer exists.");
      continue;
    }
    if (!categories.has(row.categoryId)) fail(row.id, "categoryId", "Choose a category.");
    const single = draft.variants.length === 1;
    const price = single && row.price !== undefined ? row.price : null;
    const mrp = single && row.mrp !== undefined ? row.mrp : null;
    if (price !== null && mrp !== null && mrp < price) fail(row.id, "mrp", "Can’t be lower than the price.");
    if (toPublish.has(row.id)) {
      // What a piece needs before customers see it.
      const prices = single ? [price ?? 0] : draft.variants.map((variant) => variant.pricePaise);
      if (prices.some((value) => value <= 0)) fail(row.id, "price", single ? "Set a price to publish." : "Set every size’s price (Edit) to publish.");
      if (row.description.length < 2) fail(row.id, "description", "Write a short description to publish.");
      if (draft._count.images === 0) fail(row.id, "name", "Add a photo (Edit) to publish.");
    }
  }
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted drafts. Nothing was saved.", errors };

  await prisma.$transaction(async (tx) => {
    for (const row of parsedRows) {
      const draft = byId.get(row.id)!;
      const publishing = toPublish.has(row.id);
      await tx.product.update({
        where: { id: row.id },
        data: {
          name: row.name,
          categoryId: row.categoryId,
          description: row.description,
          deity: row.deity,
          material: row.material,
          ...(publishing ? { isDraft: false, isActive: true } : {}),
        },
      });
      if (draft.variants.length === 1) {
        await tx.productVariant.update({
          where: { id: draft.variants[0].id },
          data: {
            ...(row.price !== undefined ? { pricePaise: row.price ?? 0 } : {}),
            ...(row.mrp !== undefined ? { mrpPaise: row.mrp } : {}),
            ...(row.stock !== undefined ? { stock: row.stock ?? 0 } : {}),
          },
        });
      }
      await tx.productImage.updateMany({ where: { productId: row.id }, data: { alt: row.name } });
      await syncProductSummary(tx, row.id);
    }
  });
  refreshDrafts();
  if (toPublish.size) {
    updateTag(CATALOG_TAG);
    revalidatePath("/", "layout");
  }
  const published = parsedRows.filter((row) => toPublish.has(row.id)).length;
  return {
    ok: true,
    message: published ? `Saved. ${published} piece${published === 1 ? " is" : "s are"} on the shop now.` : `Saved ${parsedRows.length} draft${parsedRows.length === 1 ? "" : "s"}.`,
  };
}

/** Deletes drafts (never a published product) and their photos. */
export async function deleteDrafts(ids: string[]): Promise<DraftsResult> {
  await requireSection("products");
  const drafts = await prisma.product.findMany({
    where: { id: { in: ids.slice(0, 500) }, isDraft: true, orderItems: { none: {} } },
    select: { id: true, images: { select: { url: true } } },
  });
  await prisma.$transaction([
    prisma.cartItem.deleteMany({ where: { productId: { in: drafts.map((draft) => draft.id) } } }),
    prisma.product.deleteMany({ where: { id: { in: drafts.map((draft) => draft.id) } } }),
  ]);
  for (const draft of drafts) for (const image of draft.images) await removePhoto(image.url);
  refreshDrafts();
  return { ok: true, message: `Deleted ${drafts.length} draft${drafts.length === 1 ? "" : "s"}.` };
}
