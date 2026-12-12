import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { CATALOG_TAG, getHomeShelf, getProductCardsByIds, type ProductCard } from "@/lib/catalog";
import { mergeSection, type HomeContent, type ProductPick, type SectionContent } from "@/lib/home-sections";
import { prisma } from "@/lib/prisma";
import { STOREFRONT_TAG, readSettings, type HomeSection } from "@/lib/settings";

/** The Setting row that holds every home page section's content. */
export const HOME_CONTENT_KEY = "homeContent";

/** Every section's content by section id: saved over the defaults. Uncached: the staff panel uses this. */
export async function readHomeContent(sections?: HomeSection[]): Promise<HomeContent> {
  const [row, list] = await Promise.all([
    prisma.setting.findUnique({ where: { key: HOME_CONTENT_KEY } }),
    sections ?? readSettings().then((settings) => settings.home.sections),
  ]);
  const saved = (row?.value ?? {}) as Record<string, unknown>;
  const content: HomeContent = Object.fromEntries(list.map((section) => [section.id, mergeSection(section.type, saved[section.id])]));

  // Until Featured Idols is saved here, keep the pieces picked with the older picker.
  const featured = content["featured-idols"];
  if (!saved["featured-idols"] && featured?.products) {
    const picks = await prisma.product.findMany({ where: { isFeatured: true }, orderBy: [{ featuredOrder: "asc" }, { name: "asc" }], select: { id: true } });
    content["featured-idols"] = { ...featured, products: { ...featured.products, picked: picks.map((product) => product.id) } };
  }
  return content;
}

/** The same, cached for the shop's home page. */
export async function getHomeContent(): Promise<HomeContent> {
  "use cache";
  cacheLife("hours");
  cacheTag(STOREFRONT_TAG, CATALOG_TAG);
  return readHomeContent();
}

/** Saves one section's content; `null` removes it (for a deleted copy). */
export async function saveHomeSection(id: string, section: SectionContent | null) {
  const row = await prisma.setting.findUnique({ where: { key: HOME_CONTENT_KEY } });
  const value = { ...((row?.value ?? {}) as Prisma.JsonObject) } as Record<string, unknown>;
  if (section) value[id] = section;
  else delete value[id];
  const json = value as Prisma.InputJsonObject;
  await prisma.setting.upsert({ where: { key: HOME_CONTENT_KEY }, create: { key: HOME_CONTENT_KEY, value: json }, update: { value: json } });
}

/** The hand-picked pieces in their order, then pieces from the chosen categories, up to `count`. */
export async function getSectionProducts(pick: ProductPick, count = pick.count): Promise<ProductCard[]> {
  const picked = await getProductCardsByIds(pick.picked.slice(0, count));
  if (picked.length >= count || pick.categories.length === 0) return picked.slice(0, count);
  const fill = await getHomeShelf(pick.categories, 0, count + picked.length);
  const ids = new Set(picked.map((product) => product.id));
  return [...picked, ...fill.filter((product) => !ids.has(product.id))].slice(0, count);
}
