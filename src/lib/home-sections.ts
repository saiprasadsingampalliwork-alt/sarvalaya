// `voices` is used by the commented-out Voices of Devotees section.
import { categoryTiles, deities, faqs, festivalCircles, guides, materials, offerCards /* , voices */ } from "@/content/home";
import { cleanFocus, type PhotoGuideKey } from "@/lib/photo-guides";
import type { HomeSectionKey } from "@/lib/settings";

/**
 * What each home page section shows, as edited in the staff panel (Homepage › a section › Edit).
 *
 * Every section has the same shape: single `fields` (heading, button…), an optional list of
 * `items` (festivals, questions…) and, for product sections, which `products` show. The specs
 * below describe the fields so one editor can handle every section; the defaults are the
 * wording the site shipped with (content/home.ts), used until a section is saved.
 *
 * This file has no database code, so the staff panel's browser code can use it too.
 */

export type FieldKind = "text" | "textarea" | "link" | "image" | "number";

export type FieldSpec = {
  key: string;
  label: string;
  kind: FieldKind;
  /** Longest text allowed (characters), or the highest number. */
  max: number;
  /** Lowest number (number fields only). */
  min?: number;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** For a button's label and link: both or neither. */
  pair?: string;
  /** Needed only once this other field is filled in, e.g. a photo's description. */
  requiredWith?: string;
  /** Photo fields: the frame the photo fills in the shop (see photo-guides.ts). */
  photo?: PhotoGuideKey;
};

export type ListSpec = { title: string; item: string; fields: FieldSpec[]; min: number; max: number; hint?: string };

export type ProductsSpec = {
  hint: string;
  /** Whether pieces can be hand-picked (otherwise only categories and the count). */
  picked: boolean;
  minCount: number;
  maxCount: number;
};


export type SectionSpec = { intro: string; fields: FieldSpec[]; list?: ListSpec; products?: ProductsSpec };

export type ProductPick = { categories: string[]; picked: string[]; count: number };
export type SectionContent = { fields: Record<string, string>; items: Record<string, string>[]; products: ProductPick | null };
/** Every section's content, by section id (a kind's original uses the kind as its id). */
export type HomeContent = Record<string, SectionContent>;

// ---------------------------------------------------------------------------------------------
// Field building blocks

const eyebrow: FieldSpec = { key: "eyebrow", label: "Small line above the title (optional)", kind: "text", max: 60, hint: "Shown in small capitals, e.g. DIVINE PRESENCE." };
const title: FieldSpec = { key: "title", label: "Title", kind: "text", max: 80, required: true };
const subtitle: FieldSpec = { key: "subtitle", label: "Line under the title (optional)", kind: "textarea", max: 240 };
const buttonLabel: FieldSpec = { key: "buttonLabel", label: "Button text (optional)", kind: "text", max: 40, pair: "buttonHref", hint: "Leave the text and link empty to hide the button." };
const buttonHref: FieldSpec = {
  key: "buttonHref",
  label: "Button link",
  kind: "link",
  max: 300,
  pair: "buttonLabel",
  placeholder: "/shop?category=god-idols",
  hint: "A page in the shop (starting with /) or a full web address.",
};
const image: FieldSpec = { key: "image", label: "Photo", kind: "image", max: 500, required: true };
const imageAlt: FieldSpec = { key: "imageAlt", label: "Describe the photo", kind: "text", max: 200, required: true, hint: "For people who can’t see it, e.g. “Brass diya and bell on a wooden shrine”." };
const link = (label = "Link"): FieldSpec => ({ key: "href", label, kind: "link", max: 300, required: true, placeholder: "/shop?deity=Ganesha" });

// ---------------------------------------------------------------------------------------------

export const sectionSpecs: Record<HomeSectionKey, SectionSpec> = {
  offers: {
    intro: "Offer cards under the hero: a photo with a big offer line and a name, and an optional strip below. An optional discount-code ribbon runs underneath.",
    fields: [
      { ...title, hint: "Shown in large capitals on a saffron band, e.g. OFFERS & DEALS." },
      {
        key: "offerCode",
        label: "Discount code to show (optional)",
        kind: "text",
        max: 30,
        hint: "A code from Discount codes, e.g. WELCOME10. The ribbon shows only while the code is switched on and in date, so customers never see a code that doesn’t work.",
      },
      {
        key: "offerText",
        label: "Ribbon text (optional)",
        kind: "text",
        max: 90,
        hint: "e.g. “Extra 10% off your first order”. Left empty, the ribbon describes the code itself, e.g. “10% off on orders of ₹999 or more”.",
      },
    ],
    list: {
      title: "Cards",
      item: "card",
      min: 1,
      max: 12,
      hint: "Six cards fill a row on computers; on phones they slide sideways. In the big line, {price} shows the lowest price and {off} the biggest saving among the pieces the card opens, worked out from the shop.",
      fields: [
        { key: "headline", label: "Big offer line", kind: "text", max: 30, required: true, hint: "e.g. “Starting {price}”, “Up to {off} off” or “Under ₹999”." },
        { key: "name", label: "Name under it", kind: "text", max: 30, required: true },
        { key: "note", label: "Strip under the card (optional)", kind: "text", max: 40, hint: "e.g. “Free pooja kumkum with every idol”. Left empty, it says “Shop Now”." },
        { ...image, photo: "categoryTile" },
        { ...imageAlt, key: "alt" },
        link("Opens"),
      ],
    },
  },
  categories: {
    intro: "A grid of upright photo cards, six to a row on computers, each opening a part of the shop.",
    fields: [{ ...title, hint: "Shown centred in spaced capitals, e.g. SHOP BY CATEGORY." }],
    list: {
      title: "Cards",
      item: "card",
      min: 2,
      max: 18,
      hint: "Six cards fill a row on computers, three on tablets and two on phones, so multiples of six look tidiest.",
      fields: [
        { key: "name", label: "Name", kind: "text", max: 30, required: true },
        { key: "line", label: "Short line under the name (optional)", kind: "text", max: 40, hint: "e.g. an offer, “Under ₹999”, or what’s inside." },
        { ...image, photo: "categoryTile" },
        { ...imageAlt, key: "alt" },
        link("Opens"),
      ],
    },
  },
  "featured-idols": {
    intro: "A large card and four smaller ones. Pick the pieces to lead with; the chosen categories fill any empty places.",
    fields: [eyebrow, title, subtitle, buttonLabel, buttonHref],
    products: { hint: "The first piece gets the large card.", picked: true, minCount: 5, maxCount: 5 },
  },
  arrivals: {
    intro: "Two tabs of sliding product cards. Pieces with the NEW badge lead the first tab and BEST SELLER the second; set badges on each product’s page.",
    fields: [
      eyebrow,
      title,
      { key: "newLabel", label: "First tab’s name", kind: "text", max: 30, required: true },
      { key: "bestLabel", label: "Second tab’s name", kind: "text", max: 30, required: true },
    ],
    products: { hint: "When fewer pieces carry the BEST SELLER badge, the second tab is topped up from these categories. The first tab is topped up with the newest pieces.", picked: false, minCount: 4, maxCount: 20 },
  },
  festivals: {
    intro: "Round festival photos with the name underneath, each opening that festival’s pieces. A festival without a photo shows a gold emblem. Rows are centred, so any number looks tidy.",
    fields: [eyebrow, { ...title, hint: "Shown centred in spaced capitals, e.g. SHOP BY FESTIVAL." }],
    list: {
      title: "Festivals",
      item: "festival",
      min: 1,
      max: 18,
      fields: [
        { key: "title", label: "Name", kind: "text", max: 30, required: true },
        { key: "text", label: "Short line under the name (optional)", kind: "text", max: 40, hint: "e.g. the month, or an offer." },
        { ...image, label: "Photo (optional)", required: false, photo: "festivalCircle", hint: "Without a photo, the circle shows a gold festival emblem." },
        { ...imageAlt, key: "alt", required: false, requiredWith: "image" },
        { ...link("Opens"), placeholder: "/shop?festival=diwali" },
      ],
    },
  },
  materials: {
    intro: "One photo beside a list of materials. Hovering a material zooms the photo onto it.",
    fields: [title, subtitle, { ...image, photo: "materials" }, imageAlt],
    list: {
      title: "Materials",
      item: "material",
      min: 1,
      max: 6,
      hint: "The zoom point is where the material sits in the photo: across from the left (0–100) and down from the top (0–100). Leave both empty to show the whole photo.",
      fields: [
        { key: "title", label: "Material", kind: "text", max: 40, required: true },
        { key: "text", label: "Line about it", kind: "text", max: 120 },
        link("Opens"),
        { key: "focusX", label: "Zoom point: across", kind: "number", min: 0, max: 100 },
        { key: "focusY", label: "Zoom point: down", kind: "number", min: 0, max: 100 },
      ],
    },
  },
  essentials: {
    intro: "Product cards with a “View all” tile at the end.",
    fields: [title, subtitle, { ...buttonLabel, label: "“View all” tile text", required: true, hint: undefined }, { ...buttonHref, label: "“View all” tile link", required: true }],
    products: { hint: "Pick pieces to show first; the chosen categories fill the rest.", picked: true, minCount: 2, maxCount: 8 },
  },
  sets: {
    intro: "Wide cards, two to a row, with the photo beside the details.",
    fields: [eyebrow, title, subtitle, buttonLabel, buttonHref],
    products: { hint: "Pick sets to show first; the chosen categories fill the rest.", picked: true, minCount: 2, maxCount: 8 },
  },
  mantra: {
    intro: "A short band with a mantra and its meaning.",
    fields: [
      { key: "label", label: "Small line above", kind: "text", max: 40 },
      { key: "mantra", label: "Mantra", kind: "text", max: 120, required: true },
      { key: "meaning", label: "Meaning", kind: "text", max: 200 },
    ],
  },
  deities: {
    intro: "A strip of deity names, each opening that deity’s pieces.",
    fields: [],
    list: {
      title: "Deities",
      item: "deity",
      min: 1,
      max: 14,
      fields: [
        { key: "mark", label: "Letter in the circle", kind: "text", max: 4, required: true, hint: "One or two Devanagari letters, e.g. गं." },
        { key: "name", label: "Name", kind: "text", max: 30, required: true },
        link("Opens"),
      ],
    },
  },
  guides: {
    intro: "The first guide shows large with the photo; the rest are listed beside it.",
    fields: [eyebrow, title, { ...image, photo: "guide" }, imageAlt],
    list: {
      title: "Guides",
      item: "guide",
      min: 1,
      max: 8,
      fields: [
        { key: "title", label: "Title", kind: "text", max: 80, required: true },
        { key: "text", label: "Summary", kind: "textarea", max: 300, required: true },
      ],
    },
  },
  /* Voices of Devotees: switched off (see homeSectionLabels in settings.ts).
  voices: {
    intro: "Customer quotes that slide past one by one.",
    fields: [title, subtitle],
    list: {
      title: "Quotes",
      item: "quote",
      min: 1,
      max: 10,
      hint: "Use real customers’ words, with their permission.",
      fields: [
        { key: "quote", label: "What they said", kind: "textarea", max: 300, required: true },
        { key: "name", label: "Name and city", kind: "text", max: 60, required: true, placeholder: "Meera Iyer, Chennai" },
      ],
    },
  },
  */
  faq: {
    intro: "Questions that open to show the answer.",
    fields: [title],
    list: {
      title: "Questions",
      item: "question",
      min: 1,
      max: 15,
      fields: [
        { key: "question", label: "Question", kind: "text", max: 150, required: true },
        { key: "answer", label: "Answer", kind: "textarea", max: 600, required: true },
      ],
    },
  },
  /* Festival banner: switched off (see homeSectionLabels in settings.ts).
  festival: {
    intro: "A coloured banner pointing to the festival collections.",
    fields: [eyebrow, title, { ...subtitle, label: "Text (optional)" }, buttonLabel, { ...buttonHref, placeholder: "/festivals" }],
  },
  */
  newsletter: {
    intro: "The email sign-up box.",
    fields: [title, subtitle],
  },
};

// ---------------------------------------------------------------------------------------------
// The wording the site shipped with

const asItems = <T extends object>(rows: readonly T[]) => rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, String(value ?? "")])));

export const defaultHomeContent: Record<HomeSectionKey, SectionContent> = {
  // TODO_CONFIRM: the title.
  offers: { fields: { title: "Offers & Deals", offerCode: "", offerText: "" }, items: asItems(offerCards), products: null },
  categories: { fields: { title: "Shop by Category" }, items: asItems(categoryTiles), products: null },
  "featured-idols": {
    fields: {
      eyebrow: "DIVINE PRESENCE",
      title: "Featured Idols",
      subtitle: "Each murti is shaped, detailed and finished by hand, then blessed with care before it reaches you.",
      buttonLabel: "View All Idols",
      buttonHref: "/shop?category=god-idols",
    },
    items: [],
    products: { categories: ["god-idols"], picked: [], count: 5 },
  },
  arrivals: {
    fields: { eyebrow: "JUST BLESSED", title: "New Arrivals & Best Sellers", newLabel: "New arrivals", bestLabel: "Best sellers" },
    items: [],
    products: { categories: ["god-idols"], picked: [], count: 10 },
  },
  festivals: {
    fields: { eyebrow: "FOR EVERY BLESSED MOMENT", title: "Shop by Festival" },
    items: asItems(festivalCircles),
    products: null,
  },
  materials: {
    fields: {
      title: "Crafted in Sacred Materials",
      subtitle: "Choose the form that suits your home mandir.",
      image: "/assets/materials-banner.jpg",
      imageAlt: "Brass, marble, panchdhatu and carved wood laid side by side",
    },
    items: materials.map((material) => ({
      title: material.title,
      text: material.text,
      href: material.href,
      focusX: material.focus ? String(material.focus.x) : "",
      focusY: material.focus ? String(material.focus.y) : "",
    })),
    products: null,
  },
  essentials: {
    fields: {
      title: "Pooja Essentials",
      subtitle: "Everything to complete your daily aarti and festival rituals.",
      buttonLabel: "View all essentials",
      buttonHref: "/shop?category=pooja-essentials",
    },
    items: [],
    products: { categories: ["pooja-essentials"], picked: [], count: 4 },
  },
  sets: {
    fields: {
      eyebrow: "READY FOR YOUR MANDIR",
      title: "Complete Mandir Sets",
      subtitle: "Idol, lamp and pooja essentials, curated together so nothing is missing.",
      buttonLabel: "View All Sets",
      buttonHref: "/shop?category=idol-sets",
    },
    items: [],
    products: { categories: ["idol-sets", "pujan-kits"], picked: [], count: 4 },
  },
  mantra: {
    fields: { label: "TODAY’S MANTRA", mantra: "ॐ गं गणपतये नमः", meaning: "Salutations to Lord Ganesha, remover of obstacles." },
    items: [],
    products: null,
  },
  deities: { fields: {}, items: asItems(deities), products: null },
  guides: {
    fields: {
      eyebrow: "LEARN & WORSHIP",
      title: "Pooja Guides",
      image: "/assets/mandir-starter.jpg",
      imageAlt: "Small brass Ganesha on a wooden shrine with a diya and bell",
    },
    items: asItems(guides),
    products: null,
  },
  /* Voices of Devotees: switched off (see homeSectionLabels in settings.ts).
  voices: {
    fields: { title: "Voices of Devotees", subtitle: "Words from families who worship with us." },
    items: asItems(voices),
    products: null,
  },
  */
  faq: { fields: { title: "Questions, Answered" }, items: asItems(faqs), products: null },
  /* Festival banner: switched off (see homeSectionLabels in settings.ts).
  festival: {
    fields: {
      eyebrow: "FESTIVAL COLLECTION",
      title: "Celebrate Every Festival with Grace",
      subtitle: "Diwali, Ganesh Chaturthi, Navratri and more: curated idol and pooja sets, ready for the occasion.",
      buttonLabel: "Shop by Festival",
      buttonHref: "/festivals",
    },
    items: [],
    products: null,
  },
  */
  newsletter: {
    fields: { title: "Receive Daily Blessings", subtitle: "Festival dates, new arrivals and a thought for your morning pooja, in your inbox." },
    items: [],
    products: null,
  },
};

// ---------------------------------------------------------------------------------------------
// Cleaning and checking what the editor sends

const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");

/** Whether a photo field has a focal point (the materials photo uses zoom points instead). */
export const hasFocus = (spec: FieldSpec) => spec.kind === "image" && spec.photo !== "materials";

function cleanFields(specs: FieldSpec[], raw: unknown): Record<string, string> {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(
    specs.flatMap((spec) => {
      const entry: [string, string] = [spec.key, text(source[spec.key])];
      // A photo's focal point is kept beside it, as "<key>Focus".
      return hasFocus(spec) ? [entry, [`${spec.key}Focus`, cleanFocus(source[`${spec.key}Focus`]) ?? ""] as [string, string]] : [entry];
    }),
  );
}

/** Keeps only the fields the section has, as trimmed text. Doesn't check them. */
export function cleanSection(key: HomeSectionKey, raw: unknown): SectionContent {
  const spec = sectionSpecs[key];
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const items = spec.list && Array.isArray(source.items) ? source.items.slice(0, spec.list.max).map((item) => cleanFields(spec.list!.fields, item)) : [];
  let products: ProductPick | null = null;
  if (spec.products) {
    const raw = (source.products ?? {}) as Record<string, unknown>;
    const list = (value: unknown) => (Array.isArray(value) ? [...new Set(value.map(text).filter(Boolean))] : []);
    const count = Number(raw.count);
    products = {
      categories: list(raw.categories),
      picked: spec.products.picked ? list(raw.picked).slice(0, 24) : [],
      count: Number.isInteger(count) ? Math.min(spec.products.maxCount, Math.max(spec.products.minCount, count)) : spec.products.maxCount,
    };
  }
  return { fields: cleanFields(spec.fields, source.fields), items, products };
}

/** Saved content over the defaults, so a field added later shows its default. */
export function mergeSection(key: HomeSectionKey, saved: unknown): SectionContent {
  const defaults = defaultHomeContent[key];
  if (!saved || typeof saved !== "object") return defaults;
  const clean = cleanSection(key, saved);
  const savedFields = ((saved as { fields?: Record<string, unknown> }).fields ?? {}) as Record<string, unknown>;
  return {
    fields: Object.fromEntries(Object.entries(clean.fields).map(([field, value]) => [field, field in savedFields ? value : (defaults.fields[field] ?? "")])),
    items: Array.isArray((saved as { items?: unknown }).items) ? clean.items : defaults.items,
    products: clean.products,
  };
}

const isLink = (value: string) => value.startsWith("/") || /^https?:\/\//.test(value);

function checkField(spec: FieldSpec, value: string): string | undefined {
  if (!value) return spec.required ? (spec.kind === "image" ? "Choose a photo." : "Fill this in.") : undefined;
  if (spec.kind === "number") {
    const number = Number(value);
    if (!Number.isFinite(number)) return "Enter a number.";
    if (number < (spec.min ?? 0) || number > spec.max) return `Between ${spec.min ?? 0} and ${spec.max}.`;
    return undefined;
  }
  if (spec.kind === "image") return undefined;
  if (value.length > spec.max) return `Keep it under ${spec.max} characters.`;
  if (spec.kind === "link" && !isLink(value)) return "Start the link with / for a page in the shop, or with https://.";
  return undefined;
}

/** Errors keyed by where they are: "fields.title", "items.2.href", "items", "products.count". */
export function checkSection(key: HomeSectionKey, content: SectionContent): Record<string, string> {
  const spec = sectionSpecs[key];
  const errors: Record<string, string> = {};

  const checkGroup = (specs: FieldSpec[], values: Record<string, string>, prefix: string) => {
    for (const field of specs) {
      const message = checkField(field, values[field.key] ?? "");
      if (message) errors[`${prefix}.${field.key}`] = message;
      if (field.requiredWith && values[field.requiredWith] && !values[field.key]) errors[`${prefix}.${field.key}`] ??= "Fill this in.";
      if (field.pair && !field.required && Boolean(values[field.key]) !== Boolean(values[field.pair])) {
        errors[`${prefix}.${values[field.key] ? field.pair : field.key}`] ??= "Give the button both a text and a link, or leave both empty.";
      }
    }
  };

  checkGroup(spec.fields, content.fields, "fields");
  if (spec.list) {
    content.items.forEach((item, index) => {
      checkGroup(spec.list!.fields, item, `items.${index}`);
      // A zoom point needs both numbers.
      if ("focusX" in item && Boolean(item.focusX) !== Boolean(item.focusY)) errors[`items.${index}.${item.focusX ? "focusY" : "focusX"}`] ??= "Fill in both, or leave both empty.";
    });
    if (content.items.length < spec.list.min) errors.items = `Add at least ${spec.list.min} ${spec.list.item}.`;
  }
  if (spec.products && content.products && !content.products.picked.length && !content.products.categories.length) {
    errors["products.categories"] = "Pick some pieces or tick at least one category.";
  }
  return errors;
}
