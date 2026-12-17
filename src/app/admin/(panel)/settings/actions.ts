"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { STOREFRONT_TAG, saveSetting } from "@/lib/settings";

export type SettingsState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

function refresh() {
  updateTag(STOREFRONT_TAG);
  revalidatePath("/", "layout");
}

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

const phone = z
  .string()
  .trim()
  .max(20)
  .refine((value) => value === "" || value.replace(/\D/g, "").length >= 10, "Enter the full number, e.g. +91 98765 43210.")
  .transform((value) => value || null);

const storeForm = z.object({
  email: z
    .string()
    .trim()
    .max(120)
    .refine((value) => value === "" || z.email().safeParse(value).success, "Enter an email address like hello@sarvalaya.in.")
    .transform((value) => value || null),
  phone,
  whatsapp: phone,
  hours: optional(120),
  line1: z.string().trim().min(3, "Enter the first line of the address.").max(120),
  line2: z.string().trim().max(120),
  city: z.string().trim().min(2, "Enter the city.").max(60),
  state: z.string().trim().min(2, "Enter the state.").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit PIN code."),
  landmark: optional(80),
  footerLine: z.string().trim().min(10, "Write a line for the footer.").max(240),
});

function fail(issues: z.core.$ZodIssue[], values: Record<string, string>): SettingsState {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0])] ??= issue.message;
  return { ok: false, message: "Please check the highlighted fields.", errors, values };
}

export async function saveStoreDetails(_previous: SettingsState | null, formData: FormData): Promise<SettingsState> {
  await requireSection("settings");
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = storeForm.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues, raw);
  const { line1, line2, ...rest } = parsed.data;
  await saveSetting("store", { ...rest, addressLines: [line1, line2].filter(Boolean) });
  refresh();
  return { ok: true, message: "Saved. The footer, About, checkout and order pages show the new details now." };
}

const wholeNumber = (label: string, min: number, max: number) =>
  z.coerce.number({ error: `Enter ${label}.` }).int("Whole numbers only.").min(min, `At least ${min}.`).max(max, `At most ${max}.`);

const optionalDays = (max: number) =>
  z.preprocess((value) => (typeof value === "string" ? value.trim() : value), z.union([z.literal("").transform(() => null), wholeNumber("days", 1, max)]));

const businessForm = z.object({
  freeShipping: z
    .string()
    .trim()
    .transform((value) => value.replace(/[₹,\s]/g, ""))
    .pipe(z.string().regex(/^\d+$/, "Enter an amount in rupees, e.g. 999. Use 0 for free delivery on every order."))
    .transform((value) => Number(value) * 100),
  lowStock: wholeNumber("a number", 0, 1000),
  damageHours: wholeNumber("the hours", 1, 720),
  returnDays: optionalDays(90),
  dispatchDays: optionalDays(30),
});

export async function saveBusinessRules(_previous: SettingsState | null, formData: FormData): Promise<SettingsState> {
  await requireSection("settings");
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = businessForm.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues, raw);
  const value = parsed.data;
  await saveSetting("business", {
    freeShippingThresholdPaise: value.freeShipping,
    lowStockThreshold: value.lowStock,
    damageClaimWindowHours: value.damageHours,
    returnWindowDays: value.returnDays,
    dispatchDays: value.dispatchDays,
    codEnabled: formData.get("codEnabled") === "on",
  });
  refresh();
  return { ok: true, message: "Saved. Product pages, the cart and checkout use the new rules now." };
}
