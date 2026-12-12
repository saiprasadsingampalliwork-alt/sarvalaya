import { cacheLife, cacheTag } from "next/cache";
import { heroSlides as defaultSlides, type HeroSlide } from "@/content/home";
import { prisma } from "@/lib/prisma";
import { STOREFRONT_TAG } from "@/lib/settings";

/**
 * The home page's hero slides, as edited in the staff panel (Homepage). If none are switched on
 * (for example before the database has the slides), the slides written in content/home.ts show.
 */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(STOREFRONT_TAG);

  const rows = await prisma.heroSlide.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { updatedAt: "asc" }] });
  if (rows.length === 0) return defaultSlides;

  return rows.map((row) => ({
    eyebrow: row.eyebrow,
    title: row.title,
    accent: row.accent || undefined,
    text: row.text,
    image: row.imageUrl,
    alt: row.imageAlt,
    focus: row.imageFocus ?? undefined,
    primary: { label: row.primaryLabel, href: row.primaryHref },
    secondary: row.secondaryLabel && row.secondaryHref ? { label: row.secondaryLabel, href: row.secondaryHref } : undefined,
  }));
}
