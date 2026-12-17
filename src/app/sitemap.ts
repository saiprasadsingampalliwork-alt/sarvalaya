import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { siteUrl } from "@/config/site";
import { CATALOG_TAG, getCategoryTree, getFestivals } from "@/lib/catalog";
import { policyLinks } from "@/content/policies";
import { prisma } from "@/lib/prisma";
import { categoryHref, festivalHref } from "@/lib/shop-params";

/**
 * /sitemap.xml: every page Google should know about. The main pages, each category and
 * festival collection, and every product on sale. Refreshed with the catalogue.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const base = siteUrl();
  const [categories, festivals, products] = await Promise.all([
    getCategoryTree(),
    getFestivals(),
    prisma.product.findMany({
      where: { isActive: true, category: { isActive: true } },
      orderBy: [{ createdAt: "asc" }, { slug: "asc" }],
      select: { slug: true, createdAt: true, images: { orderBy: { sortOrder: "asc" }, select: { url: true } } },
    }),
  ]);

  const pages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/festivals`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.5 },
    ...policyLinks.map((link) => ({ url: `${base}${link.href}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];

  const collections: MetadataRoute.Sitemap = [
    ...categories.flatMap((category) => [category, ...category.children]).map((category) => ({
      url: `${base}${categoryHref(category.slug)}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...festivals.map((festival) => ({ url: `${base}${festivalHref(festival.slug)}`, changeFrequency: "weekly" as const, priority: 0.7 })),
  ];

  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${base}/product/${product.slug}`,
    lastModified: product.createdAt,
    changeFrequency: "weekly",
    priority: 0.8,
    images: product.images.map((image) => (image.url.startsWith("http") ? image.url : `${base}${image.url}`)),
  }));

  return [...pages, ...collections, ...productPages];
}
