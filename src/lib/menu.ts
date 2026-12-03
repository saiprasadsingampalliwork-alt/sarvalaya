import { getCategoryTree, getFestivals } from "@/lib/catalog";
import { categoryHref, festivalHref } from "@/lib/shop-params";

export type MenuLink = { label: string; href: string };
export type MenuSection = MenuLink & { slug: string; items: MenuLink[] };
export type Menu = { categories: MenuSection[]; festivals: MenuLink[] };

/** Categories (with their subcategories) and festivals, for the header menus and footer. */
export async function getMenu(): Promise<Menu> {
  const [tree, festivals] = await Promise.all([getCategoryTree(), getFestivals()]);

  return {
    categories: tree.map((category) => ({
      slug: category.slug,
      label: category.name,
      href: categoryHref(category.slug),
      items: category.children.map((child) => ({ label: child.name, href: categoryHref(child.slug) })),
    })),
    festivals: festivals.map((festival) => ({ label: festival.name, href: festivalHref(festival.slug) })),
  };
}
