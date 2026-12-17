"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { UploadError, photoFrom, removePhoto, storePhoto } from "@/lib/admin/upload";
import { CATALOG_TAG } from "@/lib/catalog";
import { cleanFocus } from "@/lib/photo-guides";
import { prisma } from "@/lib/prisma";

/** Categories (two levels) and festivals (tags): both edited the same way. */

export type GroupKind = "category" | "festival";
export type GroupState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

/** Festivals are changed with the same actions, so each checks the section the kind belongs to. */
function sectionFor(kind: GroupKind) {
  return kind === "category" ? "categories" : "festivals";
}

function refresh(kind: GroupKind) {
  updateTag(CATALOG_TAG);
  revalidatePath("/", "layout");
  revalidatePath(kind === "category" ? "/admin/categories" : "/admin/festivals");
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const schema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(60),
  slug: z.string().trim().toLowerCase().max(60),
  description: z.string().trim().max(500),
  parentId: z.string().max(40),
});

async function slugTaken(kind: GroupKind, slug: string, exceptId: string) {
  const where = { slug, ...(exceptId ? { id: { not: exceptId } } : {}) };
  return kind === "category" ? Boolean(await prisma.category.findFirst({ where, select: { id: true } })) : Boolean(await prisma.festival.findFirst({ where, select: { id: true } }));
}

export async function saveGroup(_previous: GroupState | null, formData: FormData): Promise<GroupState> {
  const kind: GroupKind = formData.get("kind") === "festival" ? "festival" : "category";
  await requireSection(sectionFor(kind));
  const id = String(formData.get("id") ?? "");
  const raw = Object.fromEntries([...formData.entries()].filter(([, value]) => typeof value === "string")) as Record<string, string>;
  const parsed = schema.safeParse({ name: raw.name ?? "", slug: raw.slug ?? "", description: raw.description ?? "", parentId: raw.parentId ?? "" });
  const fail = (errors: Record<string, string>, message = "Please check the highlighted fields.") => ({ ok: false, message, errors, values: raw });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return fail(errors);
  }

  const { name, description } = parsed.data;
  const slug = parsed.data.slug || slugify(name);
  if (!slugPattern.test(slug)) return fail({ slug: "Use lowercase letters, numbers and hyphens, e.g. pooja-thali." });
  if (await slugTaken(kind, slug, id)) return fail({ slug: `Another ${kind} already uses “${slug}”. Choose a different one.` });

  const existing = id ? (kind === "category" ? await prisma.category.findUnique({ where: { id } }) : await prisma.festival.findUnique({ where: { id } })) : null;
  if (id && !existing) return { ok: false, message: `This ${kind} no longer exists.` };

  let imageUrl = existing?.imageUrl ?? null;
  try {
    const photo = photoFrom(formData);
    if (photo) imageUrl = await storePhoto(photo, kind === "category" ? "categories" : "festivals");
  } catch (error) {
    if (error instanceof UploadError) return fail({ photo: error.message }, error.message);
    throw error;
  }
  if (formData.get("removePhoto") === "on") imageUrl = null;

  const isActive = formData.get("isActive") === "on";
  // A new photo starts centred unless a point was picked for it.
  const imageFocus = imageUrl ? cleanFocus(formData.get("imageFocus")) : null;
  const common = { name, slug, description: description || null, imageUrl, imageFocus, isActive };

  if (kind === "category") {
    let parentId: string | null = parsed.data.parentId || null;
    if (parentId) {
      const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
      if (!parent || parent.parentId) return fail({ parentId: "Choose a top-level category (the shop has two levels)." });
      if (parentId === id) parentId = null;
      if (id && (await prisma.category.count({ where: { parentId: id } })) > 0) return fail({ parentId: "This category has its own sub-categories, so it must stay at the top level." });
    }
    if (id) {
      await prisma.category.update({ where: { id }, data: { ...common, parentId } });
    } else {
      const last = await prisma.category.aggregate({ where: { parentId }, _max: { sortOrder: true } });
      await prisma.category.create({ data: { ...common, parentId, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
    }
  } else if (id) {
    await prisma.festival.update({ where: { id }, data: common });
  } else {
    const last = await prisma.festival.aggregate({ _max: { sortOrder: true } });
    await prisma.festival.create({ data: { ...common, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  }

  if (existing?.imageUrl && existing.imageUrl !== imageUrl) await removePhoto(existing.imageUrl);
  refresh(kind);
  redirect(`${kind === "category" ? "/admin/categories" : "/admin/festivals"}?saved=1`);
}

export async function setGroupActive(kind: GroupKind, id: string, isActive: boolean) {
  await requireSection(sectionFor(kind));
  if (kind === "category") await prisma.category.updateMany({ where: { id }, data: { isActive } });
  else await prisma.festival.updateMany({ where: { id }, data: { isActive } });
  refresh(kind);
}

/** Moves a category among its siblings (or a festival in the list). */
export async function moveGroup(kind: GroupKind, id: string, direction: "up" | "down") {
  await requireSection(sectionFor(kind));
  let ids: string[];
  if (kind === "category") {
    const item = await prisma.category.findUnique({ where: { id }, select: { parentId: true } });
    if (!item) return;
    ids = (await prisma.category.findMany({ where: { parentId: item.parentId }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true } })).map((row) => row.id);
  } else {
    ids = (await prisma.festival.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true } })).map((row) => row.id);
  }
  const index = ids.indexOf(id);
  const swap = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swap < 0 || swap >= ids.length) return;
  [ids[index], ids[swap]] = [ids[swap], ids[index]];
  await prisma.$transaction(
    ids.map((rowId, order) => (kind === "category" ? prisma.category.update({ where: { id: rowId }, data: { sortOrder: order } }) : prisma.festival.update({ where: { id: rowId }, data: { sortOrder: order } }))),
  );
  refresh(kind);
}

export async function deleteGroup(kind: GroupKind, id: string): Promise<GroupState> {
  await requireSection(sectionFor(kind));
  if (kind === "category") {
    const category = await prisma.category.findUnique({ where: { id }, select: { imageUrl: true, _count: { select: { products: true, children: true } } } });
    if (!category) return { ok: true, message: "Already deleted." };
    if (category._count.children > 0) return { ok: false, message: "Move or delete its sub-categories first." };
    if (category._count.products > 0) return { ok: false, message: `It still holds ${category._count.products} product(s). Move them to another category first, or switch it off.` };
    await prisma.category.delete({ where: { id } });
    if (category.imageUrl) await removePhoto(category.imageUrl);
  } else {
    const festival = await prisma.festival.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!festival) return { ok: true, message: "Already deleted." };
    // Products keep their category; they only lose this festival tag.
    await prisma.festival.delete({ where: { id } });
    if (festival.imageUrl) await removePhoto(festival.imageUrl);
  }
  refresh(kind);
  return { ok: true, message: "Deleted." };
}
