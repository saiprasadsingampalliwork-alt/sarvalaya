"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { COUPONS_TAG, normaliseCode } from "@/lib/coupons";
import { prisma } from "@/lib/prisma";

export type CouponState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

const rupees = z
  .string()
  .trim()
  .transform((value) => value.replace(/[₹,\s]/g, ""))
  .pipe(z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter an amount in rupees, e.g. 500."))
  .transform((value) => Math.round(Number(value) * 100));
const optionalRupees = z.union([z.literal("").transform(() => null), rupees]);
const optionalCount = z.union([z.literal("").transform(() => null), z.coerce.number().int("Whole numbers only.").min(1, "At least 1, or leave it empty.").max(1_000_000)]);
/** A date from <input type="date">, read as the start (or end) of that day in India. */
const day = (end: boolean) =>
  z.union([
    z.literal("").transform(() => null),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date.")
      .transform((value) => new Date(`${value}T${end ? "23:59:59" : "00:00:00"}+05:30`)),
  ]);

const schema = z
  .object({
    code: z
      .string()
      .transform(normaliseCode)
      .pipe(z.string().regex(/^[A-Z0-9_-]{3,20}$/, "Use 3 to 20 letters or numbers, e.g. DIWALI10.")),
    description: z.string().trim().max(120),
    type: z.enum(["PERCENT", "FLAT"]),
    percent: z.string().trim(),
    flat: z.string().trim(),
    minOrder: optionalRupees,
    maxDiscount: optionalRupees,
    startsAt: day(false),
    endsAt: day(true),
    maxUses: optionalCount,
  })
  .transform((value, context) => {
    let amount = 0;
    if (value.type === "PERCENT") {
      const percent = Number(value.percent);
      if (!/^\d+$/.test(value.percent) || percent < 1 || percent > 90) context.addIssue({ code: "custom", path: ["percent"], message: "Enter a whole percentage from 1 to 90." });
      amount = percent;
    } else {
      const parsed = rupees.safeParse(value.flat);
      if (!parsed.success || parsed.data <= 0) context.addIssue({ code: "custom", path: ["flat"], message: "Enter the amount off in rupees, e.g. 200." });
      amount = parsed.success ? parsed.data : 0;
    }
    if (value.startsAt && value.endsAt && value.endsAt < value.startsAt) context.addIssue({ code: "custom", path: ["endsAt"], message: "The end date is before the start date." });
    return { ...value, amount };
  });

export async function saveCoupon(_previous: CouponState | null, formData: FormData): Promise<CouponState> {
  await requireSection("discounts");
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const id = raw.id ?? "";
  const parsed = schema.safeParse({
    code: raw.code ?? "",
    description: raw.description ?? "",
    type: raw.type,
    percent: raw.percent ?? "",
    flat: raw.flat ?? "",
    minOrder: raw.minOrder ?? "",
    maxDiscount: raw.maxDiscount ?? "",
    startsAt: raw.startsAt ?? "",
    endsAt: raw.endsAt ?? "",
    maxUses: raw.maxUses ?? "",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", errors, values: raw };
  }
  const value = parsed.data;
  const taken = await prisma.coupon.findFirst({ where: { code: value.code, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (taken) return { ok: false, message: "Please check the highlighted fields.", errors: { code: "Another discount already uses this code." }, values: raw };

  if (id) {
    // Orders remember the code's text, so a code that has been used keeps its name.
    const current = await prisma.coupon.findUnique({ where: { id }, select: { code: true, usedCount: true } });
    if (current && current.usedCount > 0 && current.code !== value.code) {
      return { ok: false, message: "Please check the highlighted fields.", errors: { code: `Orders have used ${current.code}, so it keeps its name. Make a new discount for a new code.` }, values: raw };
    }
  }

  const data = {
    code: value.code,
    description: value.description || null,
    type: value.type,
    value: value.amount,
    minOrderPaise: value.minOrder ?? 0,
    maxDiscountPaise: value.type === "PERCENT" ? value.maxDiscount : null,
    startsAt: value.startsAt,
    endsAt: value.endsAt,
    maxUses: value.maxUses,
    firstOrderOnly: formData.get("firstOrderOnly") === "on",
    isActive: formData.get("isActive") === "on",
  };
  if (id) {
    const updated = await prisma.coupon.updateMany({ where: { id }, data });
    if (updated.count === 0) return { ok: false, message: "This discount no longer exists." };
  } else {
    await prisma.coupon.create({ data });
  }
  revalidatePath("/admin/discounts");
  updateTag(COUPONS_TAG);
  redirect("/admin/discounts?saved=1");
}

export async function setCouponActive(id: string, isActive: boolean) {
  await requireSection("discounts");
  await prisma.coupon.updateMany({ where: { id }, data: { isActive } });
  revalidatePath("/admin/discounts");
  updateTag(COUPONS_TAG);
}

/** Deletes a code nobody has used yet; used codes stay for the order history and can be switched off. */
export async function deleteCoupon(id: string): Promise<CouponState> {
  await requireSection("discounts");
  const coupon = await prisma.coupon.findUnique({ where: { id }, select: { usedCount: true } });
  if (!coupon) return { ok: true, message: "Already deleted." };
  if (coupon.usedCount > 0) return { ok: false, message: "Orders have used this code, so it can only be switched off." };
  await prisma.coupon.delete({ where: { id } });
  revalidatePath("/admin/discounts");
  updateTag(COUPONS_TAG);
  return { ok: true, message: "Deleted." };
}
