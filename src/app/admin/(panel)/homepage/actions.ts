"use server";
import { randomBytes } from "node:crypto";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { UploadError, photoFrom, removePhoto, storePhoto } from "@/lib/admin/upload";
import { CATALOG_TAG } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { clearSectionDraft, writeSectionDraft } from "@/lib/admin/section-draft";
import { readHomeContent, saveHomeSection } from "@/lib/home-content";
import { cleanFocus } from "@/lib/photo-guides";
import { checkSection, cleanSection, sectionSpecs, type SectionContent } from "@/lib/home-sections";
import { STOREFRONT_TAG, readSettings, saveSetting, sectionName, type HomeSectionKey } from "@/lib/settings";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

function refreshStorefront() {
  updateTag(STOREFRONT_TAG);
  revalidatePath("/", "layout");
}

function fieldErrors(issues: z.core.$ZodIssue[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/** A link inside the shop ("/shop?deity=Shiva") or a full web address. */
const linkSchema = z
  .string()
  .trim()
  .max(300)
  .refine((value) => value === "" || value.startsWith("/") || /^https?:\/\//.test(value), "Start the link with / for a page in the shop, or with https://.");

// ---------------------------------------------------------------------------------------------
// Announcement bar

const announcementSchema = z.object({
  text: z.string().trim().max(160, "Keep it under 160 characters so it fits on a phone."),
  href: linkSchema,
});

export async function saveAnnouncement(_previous: FormState | null, formData: FormData): Promise<FormState> {
  await requireSection("homepage");
  const parsed = announcementSchema.safeParse({ text: formData.get("text") ?? "", href: formData.get("href") ?? "" });
  const enabled = formData.get("enabled") === "on";
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error.issues) };
  if (enabled && !parsed.data.text) return { ok: false, message: "Write the announcement before switching it on.", errors: { text: "Write the announcement." } };

  await saveSetting("announcement", { enabled, text: parsed.data.text, href: parsed.data.href || null });
  refreshStorefront();
  return { ok: true, message: enabled ? "Saved. The bar now shows above the shop’s header." : "Saved. The bar is switched off." };
}

// ---------------------------------------------------------------------------------------------
// Home page sections

export async function saveSections(_previous: FormState | null, formData: FormData): Promise<FormState> {
  await requireSection("homepage");
  const { home } = await readSettings();
  const byId = new Map(home.sections.map((section) => [section.id, section]));
  const order = String(formData.get("order") ?? "")
    .split(",")
    .flatMap((id) => byId.get(id) ?? []);
  const visible = new Set(formData.getAll("visible").map(String));
  if (order.length === 0) return { ok: false, message: "Something went wrong. Reload the page and try again." };
  // Sections added in another tab since this page loaded keep their place at the end.
  const missing = home.sections.filter((section) => !order.includes(section));
  await saveSetting("home", {
    ...home,
    sections: [...order.map((section) => ({ ...section, visible: visible.has(section.id) })), ...missing],
    showSampleReviews: formData.get("showSampleReviews") === "on",
  });
  refreshStorefront();
  return { ok: true, message: "Saved. The home page shows the new layout now." };
}

// ---------------------------------------------------------------------------------------------
// What each section says and shows

export type SectionState = FormState & { content?: SectionContent; settings?: SectionSettings };

/** Every photo address in a section, to tidy up photos that were replaced. */
function photosIn(content: SectionContent, key: HomeSectionKey) {
  const spec = sectionSpecs[key];
  const urls = spec.fields.filter((field) => field.kind === "image").map((field) => content.fields[field.key]);
  for (const item of content.items) urls.push(...(spec.list?.fields ?? []).filter((field) => field.kind === "image").map((field) => item[field.key]));
  return urls.filter(Boolean);
}

const sectionSettingsSchema = z.object({
  name: z.string().trim().max(60, "Keep the name under 60 characters."),
  visible: z.boolean(),
  showFrom: z.string().nullable(),
  showUntil: z.string().nullable(),
});
export type SectionSettings = z.infer<typeof sectionSettingsSchema>;

const isoTime = (value: string | null) => (value && !Number.isNaN(Date.parse(value)) ? new Date(value).toISOString() : null);

/**
 * Saves one section: its content and its settings (name, schedule). The editor sends both
 * as JSON (`content`, `settings`), and any new photos as files named after where they go:
 * `file:fields.image` or `file:items.2.image`.
 */
export async function saveSectionContent(id: string, formData: FormData): Promise<SectionState> {
  const staff = await requireSection("homepage");
  const { home } = await readSettings();
  const instance = home.sections.find((section) => section.id === id);
  if (!instance) return { ok: false, message: "This section no longer exists. It may have been deleted in another tab." };
  const section = instance.type;
  const spec = sectionSpecs[section];

  let raw: unknown;
  let rawSettings: unknown;
  try {
    raw = JSON.parse(String(formData.get("content") ?? ""));
    rawSettings = JSON.parse(String(formData.get("settings") ?? "{}"));
  } catch {
    return { ok: false, message: "Something went wrong. Reload the page and try again." };
  }
  const content = cleanSection(section, raw);
  const parsedSettings = sectionSettingsSchema.safeParse(rawSettings);
  if (!parsedSettings.success) return { ok: false, message: "Please check the highlighted fields.", errors: { "settings.name": parsedSettings.error.issues[0]?.message ?? "Check this." } };
  const isOriginal = id === section;
  const settings: SectionSettings = {
    ...parsedSettings.data,
    name: isOriginal ? "" : parsedSettings.data.name,
    showFrom: isoTime(parsedSettings.data.showFrom),
    showUntil: isoTime(parsedSettings.data.showUntil),
  };

  // Check every new photo before storing any of them.
  const uploads: { path: string; file: File }[] = [];
  try {
    for (const name of new Set([...formData.keys()].filter((entry) => entry.startsWith("file:")))) {
      const file = photoFrom(formData, name);
      if (file) uploads.push({ path: name.slice("file:".length), file });
    }
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message };
    throw error;
  }
  // A photo counts as chosen for the checks below; it's stored once everything else is fine.
  const target = (path: string) => {
    const [group, index, field] = path.split(".");
    if (group === "fields" && spec.fields.some((entry) => entry.key === index && entry.kind === "image")) return { values: content.fields, field: index };
    const item = content.items[Number(index)];
    if (group === "items" && item && spec.list?.fields.some((entry) => entry.key === field && entry.kind === "image")) return { values: item, field };
    return null;
  };
  const pending = uploads.flatMap((upload) => {
    const place = target(upload.path);
    if (!place) return [];
    place.values[place.field] ||= "pending";
    return [{ ...upload, place }];
  });

  const errors = checkSection(section, content);
  if (!isOriginal && !settings.name) errors["settings.name"] = "Give the copy a name, so you can tell it apart.";
  if (settings.showFrom && settings.showUntil && settings.showUntil <= settings.showFrom) errors["settings.showUntil"] = "Pick a time after the start.";
  if (Object.keys(errors).length) return { ok: false, message: "Please check the highlighted fields.", errors };

  // Only pieces and categories that still exist.
  if (content.products) {
    const [products, categories] = await Promise.all([
      prisma.product.findMany({ where: { id: { in: content.products.picked } }, select: { id: true } }),
      prisma.category.findMany({ where: { slug: { in: content.products.categories } }, select: { slug: true } }),
    ]);
    const ids = new Set(products.map((product) => product.id));
    const slugs = new Set(categories.map((category) => category.slug));
    content.products = { ...content.products, picked: content.products.picked.filter((pickId) => ids.has(pickId)), categories: content.products.categories.filter((slug) => slugs.has(slug)) };
  }

  try {
    for (const upload of pending) upload.place.values[upload.place.field] = await storePhoto(upload.file, "home");
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message };
    throw error;
  }

  const all = await readHomeContent(home.sections);
  const before = all[id];
  await saveHomeSection(id, content);
  await saveSetting("home", { ...home, sections: home.sections.map((entry) => (entry.id === id ? { ...entry, ...settings } : entry)) });
  // Remove photos that no section uses any more (a copy may share its original's photos).
  const kept = new Set(home.sections.filter((entry) => entry.id !== id).flatMap((entry) => photosIn(all[entry.id], entry.type)));
  for (const url of photosIn(content, section)) kept.add(url);
  for (const url of photosIn(before, section)) if (!kept.has(url)) await removePhoto(url);

  await clearSectionDraft(staff.id);

  refreshStorefront();
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/homepage");
  return { ok: true, message: "Saved. The home page shows it now.", content, settings };
}

/** Keeps the editor's unsaved changes for the live preview. */
export async function storeSectionDraft(id: string, content: string) {
  const staff = await requireSection("homepage");
  // A section's content is small; anything larger isn't from the editor.
  if (content.length > 200_000) return;
  try {
    await writeSectionDraft(staff.id, { id, content: JSON.parse(content) });
  } catch {
    // Not JSON: nothing to preview.
  }
}

/** Copies a section (its content) to just below it, switched off, and opens the copy. */
export async function duplicateSection(id: string) {
  await requireSection("homepage");
  const { home } = await readSettings();
  const index = home.sections.findIndex((section) => section.id === id);
  if (index < 0) return;
  const source = home.sections[index];
  const copyId = `copy-${randomBytes(4).toString("hex")}`;
  const content = (await readHomeContent(home.sections))[id];
  await saveHomeSection(copyId, content);
  const copy = { ...source, id: copyId, name: `${sectionName(source)} (copy)`.slice(0, 60), visible: false };
  await saveSetting("home", { ...home, sections: [...home.sections.slice(0, index + 1), copy, ...home.sections.slice(index + 1)] });
  revalidatePath("/admin/homepage");
  redirect(`/admin/homepage/sections/${copyId}?copied=1`);
}

/** Deletes a copied section. The originals can only be switched off. */
export async function deleteSection(id: string): Promise<FormState> {
  await requireSection("homepage");
  const { home } = await readSettings();
  const section = home.sections.find((entry) => entry.id === id);
  if (!section) return { ok: true, message: "Already deleted." };
  if (section.id === section.type) return { ok: false, message: "The original sections can’t be deleted. Untick it to hide it instead." };
  const all = await readHomeContent(home.sections);
  await saveSetting("home", { ...home, sections: home.sections.filter((entry) => entry.id !== id) });
  await saveHomeSection(id, null);
  const kept = new Set(home.sections.filter((entry) => entry.id !== id).flatMap((entry) => photosIn(all[entry.id], entry.type)));
  for (const url of photosIn(all[id], section.type)) if (!kept.has(url)) await removePhoto(url);
  refreshStorefront();
  revalidatePath("/admin/homepage");
  return { ok: true, message: `Deleted “${sectionName(section)}”.` };
}

// ---------------------------------------------------------------------------------------------
// Hero slides

const slideSchema = z
  .object({
    eyebrow: z.string().trim().max(60),
    title: z.string().trim().min(1, "Write a title.").max(60),
    accent: z.string().trim().max(40),
    text: z.string().trim().min(1, "Write a line or two under the title.").max(500),
    imageAlt: z.string().trim().min(3, "Describe the photo for people who can’t see it.").max(200),
    primaryLabel: z.string().trim().min(1, "Name the main button.").max(40),
    primaryHref: linkSchema.refine((value) => value !== "", "Where should the main button go?"),
    secondaryLabel: z.string().trim().max(40),
    secondaryHref: linkSchema,
  })
  .refine((value) => Boolean(value.secondaryLabel) === Boolean(value.secondaryHref), {
    path: ["secondaryHref"],
    message: "Give the second button both a label and a link, or leave both empty.",
  });

export async function saveSlide(_previous: FormState | null, formData: FormData): Promise<FormState> {
  await requireSection("homepage");
  const id = String(formData.get("id") ?? "");
  const raw = Object.fromEntries([...formData.entries()].filter(([, value]) => typeof value === "string")) as Record<string, string>;
  const parsed = slideSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error.issues), values: raw };

  const existing = id ? await prisma.heroSlide.findUnique({ where: { id } }) : null;
  if (id && !existing) return { ok: false, message: "This slide no longer exists." };

  let imageUrl = existing?.imageUrl;
  try {
    const photo = photoFrom(formData);
    if (photo) imageUrl = await storePhoto(photo, "hero");
  } catch (error) {
    if (error instanceof UploadError) return { ok: false, message: error.message, errors: { photo: error.message }, values: raw };
    throw error;
  }
  if (!imageUrl) return { ok: false, message: "Choose a photo for the slide.", errors: { photo: "Choose a photo." }, values: raw };

  const data = {
    ...parsed.data,
    secondaryLabel: parsed.data.secondaryLabel || null,
    secondaryHref: parsed.data.secondaryHref || null,
    imageUrl,
    imageFocus: cleanFocus(formData.get("imageFocus")),
    isActive: formData.get("isActive") === "on",
  };

  if (existing) {
    if (!data.isActive && existing.isActive && (await prisma.heroSlide.count({ where: { isActive: true } })) <= 1) {
      return { ok: false, message: "This is the only slide switched on. Switch another on first; the home page needs at least one.", values: raw };
    }
    await prisma.heroSlide.update({ where: { id }, data });
    if (existing.imageUrl !== imageUrl) await removePhoto(existing.imageUrl);
  } else {
    const last = await prisma.heroSlide.aggregate({ _max: { sortOrder: true } });
    await prisma.heroSlide.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? -1) + 1 } });
  }

  refreshStorefront();
  revalidatePath("/admin/homepage");
  redirect("/admin/homepage?saved=slide");
}

export async function moveSlide(id: string, direction: "up" | "down") {
  await requireSection("homepage");
  const slides = await prisma.heroSlide.findMany({ orderBy: [{ sortOrder: "asc" }, { updatedAt: "asc" }], select: { id: true } });
  const index = slides.findIndex((slide) => slide.id === id);
  const swap = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || swap < 0 || swap >= slides.length) return;
  [slides[index], slides[swap]] = [slides[swap], slides[index]];
  await prisma.$transaction(slides.map((slide, order) => prisma.heroSlide.update({ where: { id: slide.id }, data: { sortOrder: order } })));
  refreshStorefront();
  revalidatePath("/admin/homepage");
}

export async function setSlideActive(id: string, isActive: boolean): Promise<FormState> {
  await requireSection("homepage");
  if (!isActive && (await prisma.heroSlide.count({ where: { isActive: true, id: { not: id } } })) === 0) {
    return { ok: false, message: "The home page needs at least one slide switched on." };
  }
  await prisma.heroSlide.updateMany({ where: { id }, data: { isActive } });
  refreshStorefront();
  revalidatePath("/admin/homepage");
  return { ok: true, message: isActive ? "Slide switched on." : "Slide switched off." };
}

export async function deleteSlide(id: string): Promise<FormState> {
  await requireSection("homepage");
  const slide = await prisma.heroSlide.findUnique({ where: { id } });
  if (!slide) return { ok: true, message: "Already deleted." };
  if (slide.isActive && (await prisma.heroSlide.count({ where: { isActive: true } })) <= 1) {
    return { ok: false, message: "This is the only slide switched on. Add or switch on another before deleting it." };
  }
  await prisma.heroSlide.delete({ where: { id } });
  await removePhoto(slide.imageUrl);
  refreshStorefront();
  revalidatePath("/admin/homepage");
  return { ok: true, message: "Slide deleted." };
}
