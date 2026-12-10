import { cacheLife, cacheTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { prisma } from "@/lib/prisma";
import { categoryHref } from "@/lib/shop-params";

/**
 * Product search. The catalogue is small (tens to a few hundred pieces), so every active
 * product is kept in one cached list and matched in memory: no search service needed, and
 * the matching can be forgiving the way a family shopping for a deity expects. "ganpati"
 * finds Ganesha, "laxmi" finds Lakshmi, "diya" finds the brass diyas, plurals and a slip of
 * one letter still match, and words can come in any order.
 */

// Other names and spellings people use, each mapped to the word the catalogue uses.
// Add to these lists as customers search for things that are not found.
const synonyms: Record<string, readonly string[]> = {
  ganesha: ["ganesh", "ganpati", "ganapati", "ganapathi", "ganapathy", "vinayaka", "vinayak", "vigneshwara", "vighneshwara", "pillaiyar", "gajanan", "ganeshji"],
  lakshmi: ["laxmi", "lakshmiji", "laxmiji", "mahalakshmi", "mahalaxmi", "lakshmidevi"],
  hanuman: ["anjaneya", "anjaneyulu", "anjaneyar", "bajrang", "bajrangbali", "maruti", "maruthi", "hanumanji", "pavanputra"],
  krishna: ["krishan", "kanha", "kanhaiya", "gopal", "gopala", "govinda", "murlidhar", "bal gopal"],
  shiva: ["siva", "shiv", "shivji", "mahadev", "mahadeva", "shankar", "shankara", "bholenath", "eshwar", "eswara", "parameswara", "nataraja", "shivling", "shivlinga", "lingam"],
  rama: ["ram", "sriram", "shriram", "ramji", "raghava", "ramachandra"],
  venkateswara: ["venkatesh", "venkatesha", "venkateshwara", "balaji", "srinivasa", "srinivas", "tirupati", "tirupathi", "venkanna", "govinda"],
  durga: ["durgamma", "ambe", "ambika", "bhavani", "kanaka durga", "kanakadurga"],
  saraswati: ["sarasvati", "saraswathi", "sharada", "sarada", "vani"],
  radha: ["radhe", "radharani"],
  "sai baba": ["sai", "saibaba", "shirdi", "sainath"],
  parivar: ["family", "parivaar"],
  idol: ["murti", "murthi", "moorti", "moorthy", "statue", "vigraham", "vigrah", "god", "gods", "deity", "deities", "figurine"],
  diya: ["diyas", "deepam", "deepa", "deep", "deepak", "diwa", "lamp", "lamps", "samai", "vilakku", "kundulu", "jyoti"],
  bell: ["ghanta", "ghanti", "gantalu", "bells"],
  incense: ["agarbatti", "agarbathi", "agarbatti", "dhoop", "dhup", "dhoopam", "sambrani", "sticks", "fragrance"],
  thali: ["plate", "thaali", "pallem", "pooja plate", "aarti"],
  mala: ["japa", "jap", "japamala", "rosary", "beads", "malas"],
  rudraksha: ["rudraksh", "rudraksham", "rudrakshi"],
  bracelet: ["kada", "band", "wristband"],
  brass: ["pital", "peetal", "pittal", "ittadi", "metal"],
  mandir: ["temple", "gudi", "devghar", "mandap", "altar"],
  pooja: ["puja", "pooja", "pujan", "poojan", "worship", "aradhana"],
  kit: ["set", "samagri", "samagri", "combo", "pack"],
};

const variantToCanonical = new Map<string, string>();
for (const [canonical, variants] of Object.entries(synonyms)) {
  for (const variant of variants) if (!variantToCanonical.has(variant)) variantToCanonical.set(variant, canonical);
}

/** Lower case, no accents or punctuation (so "Ganesh–Lakshmi" reads as "ganesh lakshmi"). */
export function normalize(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A rough singular, so "idols", "diyas" and "malas" match "idol", "diya" and "mala". */
function stem(word: string) {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith("es") && /(sh|ch|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function words(text: string) {
  return normalize(text).split(" ").filter(Boolean).map(stem);
}

/** How many single-letter edits turn one word into the other, stopping early past `limit`. */
function editDistance(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > limit) return limit + 1;
    previous = current;
  }
  return previous[b.length];
}

type Field = "name" | "deity" | "category" | "material" | "description";
const fieldWeight: Record<Field, number> = { name: 10, deity: 8, category: 6, material: 4, description: 1.5 };

export type SearchEntry = {
  id: string;
  slug: string;
  name: string;
  pricePaise: number;
  stock: number;
  categoryName: string;
  image: { url: string; alt: string } | null;
  fields: Record<Field, string[]>;
  /** Order in the shop's "featured" sort, to break ties. */
  rank: number;
};

/** Every active product, prepared for matching. Cached with the catalogue. */
export async function getSearchIndex(): Promise<SearchEntry[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);

  const products = await prisma.product.findMany({
    where: { isActive: true, category: { isActive: true } },
    orderBy: [{ createdAt: "asc" }, { slug: "asc" }],
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      category: { select: { name: true, parent: { select: { name: true } } } },
    },
  });

  return products.map((product, rank) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    pricePaise: product.pricePaise,
    stock: product.stock,
    categoryName: product.category.name,
    image: product.images[0] ? { url: product.images[0].url, alt: product.images[0].alt } : null,
    fields: {
      name: words(product.name),
      deity: words(product.deity ?? ""),
      category: words(`${product.category.name} ${product.category.parent?.name ?? ""}`),
      material: words(product.material ?? ""),
      description: words(product.description),
    },
    rank,
  }));
}

/** The words a query word can match: itself, its catalogue word, and that word's other names. */
function expand(word: string) {
  const canonical = variantToCanonical.get(word) ?? (synonyms[word] ? word : undefined);
  const forms = new Set([word]);
  if (canonical) {
    for (const part of canonical.split(" ")) forms.add(part);
    for (const variant of synonyms[canonical]) for (const part of variant.split(" ")) forms.add(stem(part));
  }
  return forms;
}

/** How well one query word matches a word list: exact 1, start of a word 0.75, one slip 0.5. */
function wordMatch(forms: Set<string>, typed: string, list: string[], isLast: boolean) {
  let best = 0;
  for (const word of list) {
    if (forms.has(word)) return 1;
    // While typing, the last word is usually unfinished: "gane" should already find Ganesha.
    if (isLast && typed.length >= 2 && word.startsWith(typed)) best = Math.max(best, 0.75);
    else if (typed.length >= 3 && word.startsWith(typed)) best = Math.max(best, 0.6);
    if (typed.length >= 5 && best < 0.5 && editDistance(typed, word, 1) <= 1) best = 0.5;
  }
  return best;
}

export type SearchHit = { entry: SearchEntry; score: number; matchedAll: boolean };

/**
 * Products for a query, best first. A product must match every word; if nothing does, the
 * products matching most of the words are returned instead (with `matchedAll` false).
 */
export function matchProducts(index: SearchEntry[], query: string): SearchHit[] {
  const typed = words(query).slice(0, 8);
  if (typed.length === 0) return [];
  const expanded = typed.map(expand);

  const hits = index.map((entry) => {
    let score = 0;
    let matched = 0;
    typed.forEach((word, position) => {
      let best = 0;
      for (const field of Object.keys(fieldWeight) as Field[]) {
        best = Math.max(best, wordMatch(expanded[position], word, entry.fields[field], position === typed.length - 1) * fieldWeight[field]);
      }
      if (best > 0) matched += 1;
      score += best;
    });
    // In-stock pieces a little ahead of sold-out ones.
    if (entry.stock <= 0) score *= 0.9;
    return { entry, score, matched };
  });

  const all = hits.filter((hit) => hit.matched === typed.length);
  const pool = all.length > 0 ? all : hits.filter((hit) => hit.matched > 0 && hit.matched >= Math.ceil(typed.length / 2));
  return pool
    .sort((a, b) => b.matched - a.matched || b.score - a.score || a.entry.rank - b.entry.rank)
    .map(({ entry, score }) => ({ entry, score, matchedAll: all.length > 0 }));
}

export type CategorySuggestion = { name: string; href: string };

/** Categories whose name matches the query, for the suggestions list. */
export async function matchCategories(query: string): Promise<CategorySuggestion[]> {
  const typed = words(query);
  if (typed.length === 0) return [];
  const categories = await getSearchCategories();
  const expanded = typed.map(expand);
  return categories
    .filter((category) => typed.every((word, position) => wordMatch(expanded[position], word, category.words, position === typed.length - 1) > 0))
    .slice(0, 3)
    .map(({ name, href }) => ({ name, href }));
}

async function getSearchCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ parentId: { sort: "asc", nulls: "first" } }, { sortOrder: "asc" }],
    select: { slug: true, name: true },
  });
  return categories.map((category) => ({ name: category.name, href: categoryHref(category.slug), words: words(category.name) }));
}

/** Searches offered before anything is typed, and on the no-results page. */
export const popularSearches = ["Ganesha", "Lakshmi", "Brass diyas", "Pooja thali", "Rudraksha", "Hanuman"] as const;

/** Clean a query from the address bar: trimmed, single spaces, at most 80 characters. */
export function cleanQuery(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
}
