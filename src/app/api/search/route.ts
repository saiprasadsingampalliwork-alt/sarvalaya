import { NextResponse, type NextRequest } from "next/server";
import { cleanQuery, getSearchIndex, matchCategories, matchProducts } from "@/lib/search";

export type SearchSuggestions = {
  query: string;
  products: { slug: string; name: string; categoryName: string; pricePaise: number; soldOut: boolean; image: { url: string; alt: string } | null }[];
  categories: { name: string; href: string }[];
  total: number;
};

/** Suggestions for the header search box, as the customer types. */
export async function GET(request: NextRequest) {
  const query = cleanQuery(request.nextUrl.searchParams.get("q") ?? undefined);
  if (query.length < 2) {
    return NextResponse.json({ query, products: [], categories: [], total: 0 } satisfies SearchSuggestions);
  }

  const [index, categories] = await Promise.all([getSearchIndex(), matchCategories(query)]);
  const hits = matchProducts(index, query).filter((hit) => hit.matchedAll);

  const body: SearchSuggestions = {
    query,
    products: hits.slice(0, 6).map(({ entry }) => ({
      slug: entry.slug,
      name: entry.name,
      categoryName: entry.categoryName,
      pricePaise: entry.pricePaise,
      soldOut: entry.stock <= 0,
      image: entry.image,
    })),
    categories,
    total: hits.length,
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "private, max-age=60" } });
}
