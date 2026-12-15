import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { business as businessDefaults } from "@/config/business";
import { store as storeDefaults } from "@/config/store";
import { prisma } from "@/lib/prisma";

/**
 * Settings the family edits in the staff panel (Store settings, Homepage). Each group is one
 * row in the Setting table; a group nobody has saved yet uses the defaults in src/config, so the
 * shop looks the same until someone changes something.
 *
 * The shop reads them through one cached call, tagged STOREFRONT_TAG; saving in the panel clears
 * that tag so the change shows at once.
 */
export const STOREFRONT_TAG = "storefront";

// ---------------------------------------------------------------------------------------------
// Store details: contact, address, hours

const storeSchema = z.object({
  email: z.string().nullable(),
  phone: z.string().nullable(),
  whatsapp: z.string().nullable(),
  hours: z.string().nullable(),
  addressLines: z.array(z.string()),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
  landmark: z.string().nullable(),
  footerLine: z.string(),
});
export type StoreSettings = z.infer<typeof storeSchema>;

const storeSettingsDefaults: StoreSettings = {
  email: storeDefaults.email,
  phone: storeDefaults.phone?.display ?? null,
  whatsapp: storeDefaults.whatsapp?.display ?? null,
  hours: storeDefaults.hours,
  addressLines: [...storeDefaults.address.lines],
  city: storeDefaults.address.city,
  state: storeDefaults.address.state,
  pincode: storeDefaults.address.pincode,
  landmark: storeDefaults.address.landmark,
  footerLine: storeDefaults.footerLine,
};

// ---------------------------------------------------------------------------------------------
// Delivery and stock rules

const businessSchema = z.object({
  freeShippingThresholdPaise: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0),
  damageClaimWindowHours: z.number().int().min(1),
  returnWindowDays: z.number().int().min(1).nullable(),
  codEnabled: z.boolean(),
  dispatchDays: z.number().int().min(1).nullable(),
});
export type BusinessSettings = z.infer<typeof businessSchema>;

const businessSettingsDefaults: BusinessSettings = {
  freeShippingThresholdPaise: businessDefaults.freeShippingThresholdPaise,
  lowStockThreshold: businessDefaults.lowStockThreshold,
  damageClaimWindowHours: businessDefaults.damageClaimWindowHours,
  returnWindowDays: businessDefaults.returnWindowDays,
  codEnabled: businessDefaults.codEnabled,
  dispatchDays: 2,
};

// ---------------------------------------------------------------------------------------------
// Announcement bar above the header

const announcementSchema = z.object({
  enabled: z.boolean(),
  text: z.string(),
  href: z.string().nullable(),
});
export type AnnouncementSettings = z.infer<typeof announcementSchema>;

const announcementDefaults: AnnouncementSettings = {
  enabled: false,
  text: "॥ Free blessed pooja kumkum with every idol order ॥",
  href: null,
};

// ---------------------------------------------------------------------------------------------
// Home page: which sections show, and in what order (the hero is always first)

export const homeSectionLabels = {
  offers: "Offers & Deals",
  categories: "Shop by Category",
  "featured-idols": "Featured Idols",
  arrivals: "New Arrivals & Best Sellers",
  festivals: "Shop by Festival",
  materials: "Crafted in Sacred Materials",
  essentials: "Pooja Essentials",
  sets: "Complete Mandir Sets",
  mantra: "Today’s mantra",
  deities: "Shop by deity strip",
  guides: "Pooja Guides",
  // Voices of Devotees: switched off. To bring it back, uncomment this line and the "voices"
  // entries in home-sections.ts and home-section.tsx.
  // voices: "Voices of Devotees",
  faq: "Questions, Answered",
  // Festival banner: switched off. To bring it back, uncomment this line and the "festival"
  // entries in home-sections.ts and home-section.tsx.
  // festival: "Festival banner",
  newsletter: "Newsletter sign-up",
} as const;
export type HomeSectionKey = keyof typeof homeSectionLabels;
export const homeSectionKeys = Object.keys(homeSectionLabels) as HomeSectionKey[];

/**
 * One section on the home page. Each kind (`type`) has an original whose id is the kind itself;
 * copies made with "Duplicate" get their own id. A section can be scheduled to show only between
 * two moments (ISO times; null means no limit).
 */
export type HomeSection = {
  id: string;
  type: HomeSectionKey;
  /** The name in the staff panel; empty for originals (they use the kind's label). */
  name: string;
  visible: boolean;
  showFrom: string | null;
  showUntil: string | null;
};

const isoOrNull = z.preprocess((value) => (typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : null), z.string().nullable());
const homeSectionSchema = z.object({
  // Older saves had only `key` (the kind) and `visible`.
  key: z.string().optional(),
  id: z.string().optional(),
  type: z.string().optional(),
  name: z.string().catch(""),
  visible: z.boolean().catch(true),
  showFrom: isoOrNull.catch(null),
  showUntil: isoOrNull.catch(null),
});

const homeSchema = z.object({
  sections: z.array(z.unknown()),
  showSampleReviews: z.boolean(),
});
export type HomeSettings = { sections: HomeSection[]; showSampleReviews: boolean };

export const originalSection = (type: HomeSectionKey): HomeSection => ({
  id: type,
  type,
  name: "",
  visible: true,
  showFrom: null,
  showUntil: null,
});

const homeDefaults = {
  sections: homeSectionKeys.map(originalSection) as unknown[],
  showSampleReviews: true,
};

/**
 * Keeps saved sections whose kind still exists, in their saved order. A kind added since the last
 * save gets its original in its usual place: before the next kind in the default order that the
 * page already has (or at the end).
 */
function normaliseHome(value: z.infer<typeof homeSchema>): HomeSettings {
  const sections: HomeSection[] = [];
  const ids = new Set<string>();
  for (const raw of value.sections) {
    const parsed = homeSectionSchema.safeParse(raw);
    if (!parsed.success) continue;
    const type = parsed.data.type ?? parsed.data.key;
    const id = parsed.data.id ?? type;
    if (!type || !(type in homeSectionLabels) || !id || ids.has(id)) continue;
    ids.add(id);
    const { key: _legacy, ...rest } = parsed.data;
    void _legacy;
    sections.push({ ...rest, id, type: type as HomeSectionKey });
  }
  homeSectionKeys.forEach((type, index) => {
    if (ids.has(type)) return;
    const later = new Set<string>(homeSectionKeys.slice(index + 1));
    const before = sections.findIndex((section) => section.id === section.type && later.has(section.type));
    if (before === -1) sections.push(originalSection(type));
    else sections.splice(before, 0, originalSection(type));
    ids.add(type);
  });
  return { sections, showSampleReviews: value.showSampleReviews };
}

/** The name staff see for a section. */
export function sectionName(section: Pick<HomeSection, "type" | "name">) {
  return section.name || homeSectionLabels[section.type];
}

/** Whether a section is switched on and inside its schedule at the given moment. */
export function sectionShowing(section: HomeSection, now: Date) {
  if (!section.visible) return false;
  if (section.showFrom && now < new Date(section.showFrom)) return false;
  if (section.showUntil && now >= new Date(section.showUntil)) return false;
  return true;
}

// ---------------------------------------------------------------------------------------------

export type SettingKey = "store" | "business" | "announcement" | "home";

export type Settings = {
  store: StoreSettings;
  business: BusinessSettings;
  announcement: AnnouncementSettings;
  home: HomeSettings;
};

/** Every settings group, saved values over the defaults. Uncached: the staff panel uses this. */
export async function readSettings(): Promise<Settings> {
  const rows = await prisma.setting.findMany();
  const saved = new Map(rows.map((row) => [row.key, row.value]));
  // A saved group is merged over the defaults, so a field added later gets its default.
  function pick<T>(key: SettingKey, schema: z.ZodType<T>, defaults: T): T {
    const parsed = schema.safeParse({ ...(defaults as object), ...((saved.get(key) as object | undefined) ?? {}) });
    return parsed.success ? parsed.data : defaults;
  }
  return {
    store: pick("store", storeSchema, storeSettingsDefaults),
    business: pick("business", businessSchema, businessSettingsDefaults),
    announcement: pick("announcement", announcementSchema, announcementDefaults),
    home: normaliseHome(pick("home", homeSchema, homeDefaults as z.infer<typeof homeSchema>)),
  };
}

/** The same, cached for the shop's pages. */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("hours");
  cacheTag(STOREFRONT_TAG);
  return readSettings();
}

export async function saveSetting<K extends SettingKey>(key: K, value: Settings[K]) {
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

// ---------------------------------------------------------------------------------------------
// Helpers for showing the store details

/** "+91 98765 43210" → "+919876543210" for tel: links. */
export function telFromDisplay(display: string) {
  const digits = display.replace(/[^\d+]/g, "");
  return digits.startsWith("+") ? digits : `+91${digits.replace(/^0/, "")}`;
}

/** A WhatsApp number as wa.me wants it: country code and number, digits only. */
export function whatsappNumber(display: string) {
  const digits = display.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits.replace(/^0/, "");
}

export function addressLines(store: StoreSettings) {
  return [...store.addressLines.filter(Boolean), `${store.city}, ${store.state} ${store.pincode}`, ...(store.landmark ? [`(${store.landmark})`] : [])];
}
