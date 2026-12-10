import { NextResponse, type NextRequest } from "next/server";
import { getProductCardsBySlugs } from "@/lib/catalog";

/**
 * Product cards for a list of slugs (?slugs=a,b,c), in the same order, for the lists kept in
 * the browser: the wishlist and recently viewed. Pieces no longer on sale are left out.
 */
export async function GET(request: NextRequest) {
  const slugs = (request.nextUrl.searchParams.get("slugs") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length <= 120)
    .slice(0, 60);
  const products = await getProductCardsBySlugs(slugs);
  return NextResponse.json(products, { headers: { "Cache-Control": "private, max-age=30" } });
}
