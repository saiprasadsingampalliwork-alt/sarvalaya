"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CATALOG_TAG } from "@/lib/catalog";
import { requireSection } from "@/lib/admin/session";
import { UploadError, photoFrom, removePhoto, storePhoto } from "@/lib/admin/upload";
import { cleanFocus } from "@/lib/photo-guides";
import { prisma } from "@/lib/prisma";
import { optionalText, parseSizes, uniqueSlug } from "@/lib/admin/product-input";
import { syncProductSummary } from "@/lib/variants";

export type ProductActionState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<string, string>>;
  /** What was typed, so the form keeps it after an error. */
  values?: Record<string, string>;
};

/** The shop reads products through a cache; clear it so changes show at once. */
function refresh(productId?: string) {
  updateTag(CATALOG_TAG);
  revalidatePath("/admin", "layout");
  // Product pages and listings read stock directly; refresh them too.
  revalidatePath("/", "layout");
  if (productId) revalidatePath(`/admin/products/${productId}`);
}

const stockSchema = z.object({ id: z.string().min(1).max(40), stock: z.coerce.number().int("Whole pieces only.").min(0, "Stock can’t be below 0.").max(100_000) });

/** Sets how many pieces of one size are in the shop (after a count, a delivery from the maker, or a sale in the store). */
export async function setStock(_previous: ProductActionState | null, formData: FormData): Promise<ProductActionState> {
  await requireSection("products");
  const parsed = stockSchema.safeParse({ id: formData.get("id"), stock: formData.get("stock") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Enter a number." };

  const variant = await prisma.productVariant.findUnique({ where: { id: parsed.data.id }, select: { productId: true } });
  if (!variant) return { ok: false, message: "This size no longer exists." };
  await prisma.$transaction(async (tx) => {
    await tx.productVariant.update({ where: { id: parsed.data.id }, data: { stock: parsed.data.stock } });
    await syncProductSummary(tx, variant.productId);
  });
  refresh(variant.productId);
  return { ok: true, message: "Saved" };
}

/** Shows or hides a product in the shop. Hidden products keep their orders and history. */
export async function setProductActive(id: string, isActive: boolean) {
  await requireSection("products");
  await prisma.product.updateMany({ where: { id }, data: { isActive } });
  refresh(id);
}

const productSchema = z
  .object({
    id: z.string().min(1).max(40),
    name: z.string().trim().min(2, "Enter a name.").max(120),
    description: z.string().trim().min(2, "Write a short description of the piece.").max(4000),
    categoryId: z.string().min(1, "Choose a category.").max(40),
    deity: optionalText(60),
    material: optionalText(60),
    badge: optionalText(30),
    isActive: z.boolean(),
  });

/** Creates a product (with its sizes and first photos) or saves an existing one. */
export async function saveProduct(_previous: ProductActionState | null, formData: FormData): Promise<ProductActionState> {
  await requireSection("products");
  const raw = Object.fromEntries([...formData.entries()].filter(([, value]) => typeof value === "string")) as Record<string, string>;
  const creating = !raw.id;
  const parsed = productSchema.safeParse({ ...raw, id: raw.id || "new", isActive: formData.get("isActive") === "on" });
  const sizes = parseSizes(raw.sizes ?? "");
  if (!parsed.success || Object.keys(sizes.errors).length) {
    const errors: Record<string, string> = { ...sizes.errors };
    for (const issue of parsed.error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", errors, values: raw };
  }

  const { id, ...data } = parsed.data;
  const category = await prisma.category.findUnique({ where: { id: data.categoryId }, select: { id: true } });
  if (!category) return { ok: false, message: "Please check the highlighted fields.", errors: { categoryId: "Choose a category." }, values: raw };
  const festivalIds = formData.getAll("festivals").map(String).filter(Boolean);
  const festivals = await prisma.festival.findMany({ where: { id: { in: festivalIds } }, select: { id: true } });
  const variantData = (size: (typeof sizes.sizes)[number], sortOrder: number) => ({
    sizeLabel: size.sizeLabel,
    pricePaise: size.price,
    mrpPaise: size.mrp,
    stock: size.stock,
    weightGrams: size.weight,
    sortOrder,
  });

  if (creating) {
    let photos: File[];
    try {
      photos = formData
        .getAll("photos")
        .filter((file): file is File => file instanceof File && file.size > 0)
        .map((file) => {
          const single = new FormData();
          single.set("photo", file);
          return photoFrom(single)!;
        });
    } catch (error) {
      if (error instanceof UploadError) return { ok: false, message: error.message, errors: { photos: error.message }, values: raw };
      throw error;
    }
    const urls: string[] = [];
    for (const photo of photos) urls.push(await storePhoto(photo, "products"));
    const slug = await uniqueSlug(data.name);
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...data,
          slug,
          pricePaise: sizes.sizes[0].price,
          stock: 0,
          festivals: { connect: festivals },
          variants: { create: sizes.sizes.map(variantData) },
          images: { create: urls.map((url, index) => ({ url, alt: data.name, sortOrder: index })) },
        },
        select: { id: true },
      });
      await syncProductSummary(tx, created.id);
      return created;
    });
    refresh(product.id);
    redirect(`/admin/products/${product.id}?created=1`);
  }

  const exists = await prisma.product.findUnique({ where: { id }, select: { variants: { select: { id: true } } } });
  if (!exists) return { ok: false, message: "This product no longer exists." };
  const known = new Set(exists.variants.map((variant) => variant.id));
  const kept = sizes.sizes.filter((size) => size.id && known.has(size.id));

  await prisma.$transaction(async (tx) => {
    // Showing a bulk-added draft in the shop from here publishes it.
    await tx.product.update({ where: { id }, data: { ...data, ...(data.isActive ? { isDraft: false } : {}), festivals: { set: festivals } } });
    // Removed sizes leave carts; past orders keep the size's name.
    await tx.productVariant.deleteMany({ where: { productId: id, id: { notIn: kept.map((size) => size.id) } } });
    // Free the names first, so two sizes can swap names without a clash.
    for (const size of kept) await tx.productVariant.update({ where: { id: size.id }, data: { sizeLabel: `__renaming_${size.id}` } });
    for (const [index, size] of sizes.sizes.entries()) {
      if (size.id && known.has(size.id)) await tx.productVariant.update({ where: { id: size.id }, data: variantData(size, index) });
      else await tx.productVariant.create({ data: { productId: id, ...variantData(size, index) } });
    }
    await syncProductSummary(tx, id);
  });
  refresh(id);
  return { ok: true, message: "Saved. The shop shows the changes now." };
}

/** Deletes a product that has never been ordered. Ordered ones can only be hidden. */
export async function deleteProduct(id: string): Promise<ProductActionState> {
  await requireSection("products");
  const product = await prisma.product.findUnique({ where: { id }, select: { _count: { select: { orderItems: true } }, images: { select: { url: true } } } });
  if (!product) redirect("/admin/products");
  if (product._count.orderItems > 0) return { ok: false, message: "This piece is in past orders, so it can’t be deleted. Hide it from the shop instead." };
  await prisma.$transaction([prisma.cartItem.deleteMany({ where: { productId: id } }), prisma.product.delete({ where: { id } })]);
  for (const image of product.images) await removePhoto(image.url);
  refresh();
  redirect("/admin/products?deleted=1");
}

// ---------------------------------------------------------------------------------------------
// Photos

export async function addPhotos(_previous: ProductActionState | null, formData: FormData): Promise<ProductActionState> {
  await requireSection("products");
  const productId = String(formData.get("productId") ?? "");
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { name: true, _count: { select: { images: true } } } });
  if (!product) return { ok: false, message: "This product no longer exists." };

  const files = formData.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
  const chosenSize = String(formData.get("variantId") ?? "");
  const variantId = chosenSize ? ((await prisma.productVariant.findFirst({ where: { id: chosenSize, productId }, select: { id: true } }))?.id ?? null) : null;
  if (files.length === 0) return { ok: false, message: "Choose one or more photos first." };
  try {
    const last = await prisma.productImage.aggregate({ where: { productId }, _max: { sortOrder: true } });
    let order = (last._max.sortOrder ?? -1) + 1;
    for (const file of files) {
      const single = new FormData();
      single.set("photo", file);
      const url = await storePhoto(photoFrom(single)!, "products");
      await prisma.productImage.create({ data: { productId, variantId, url, alt: product.name, sortOrder: order++ } });
    }
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message };
    throw error;
  }
  refresh(productId);
  return { ok: true, message: files.length === 1 ? "Photo added." : `${files.length} photos added.` };
}

export async function updatePhotoAlt(id: string, alt: string): Promise<ProductActionState> {
  await requireSection("products");
  const text = alt.trim().slice(0, 200);
  if (text.length < 3) return { ok: false, message: "Describe the photo in a few words." };
  const image = await prisma.productImage.update({ where: { id }, data: { alt: text }, select: { productId: true } });
  refresh(image.productId);
  return { ok: true, message: "Saved" };
}

/** Ties a photo to one size (shown when that size is picked), or to the piece as a whole. */
export async function setPhotoFocus(id: string, focus: string): Promise<ProductActionState> {
  await requireSection("products");
  const updated = await prisma.productImage.updateMany({ where: { id }, data: { focus: cleanFocus(focus) } });
  if (updated.count === 0) return { ok: false, message: "This photo no longer exists." };
  const image = await prisma.productImage.findUnique({ where: { id }, select: { productId: true } });
  if (image) refresh(image.productId);
  return { ok: true, message: "Saved" };
}

export async function setPhotoSize(id: string, variantId: string | null): Promise<ProductActionState> {
  await requireSection("products");
  const image = await prisma.productImage.findUnique({ where: { id }, select: { productId: true } });
  if (!image) return { ok: false, message: "This photo no longer exists." };
  if (variantId) {
    const variant = await prisma.productVariant.findFirst({ where: { id: variantId, productId: image.productId }, select: { id: true } });
    if (!variant) return { ok: false, message: "That size no longer exists." };
  }
  await prisma.productImage.update({ where: { id }, data: { variantId } });
  refresh(image.productId);
  return { ok: true, message: "Saved" };
}

export async function movePhoto(id: string, direction: "up" | "down") {
  await requireSection("products");
  const image = await prisma.productImage.findUnique({ where: { id }, select: { productId: true } });
  if (!image) return;
  const images = await prisma.productImage.findMany({ where: { productId: image.productId }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true } });
  const index = images.findIndex((item) => item.id === id);
  const swap = direction === "up" ? index - 1 : index + 1;
  if (swap < 0 || swap >= images.length) return;
  [images[index], images[swap]] = [images[swap], images[index]];
  await prisma.$transaction(images.map((item, order) => prisma.productImage.update({ where: { id: item.id }, data: { sortOrder: order } })));
  refresh(image.productId);
}

export async function deletePhoto(id: string): Promise<ProductActionState> {
  await requireSection("products");
  const image = await prisma.productImage.findUnique({ where: { id } });
  if (!image) return { ok: true, message: "Already deleted." };
  await prisma.productImage.delete({ where: { id } });
  await removePhoto(image.url);
  refresh(image.productId);
  return { ok: true, message: "Photo deleted." };
}
