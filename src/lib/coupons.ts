import type { Coupon } from "@/generated/prisma/client";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";

/** Discount codes are stored and typed in capitals, without spaces: "DIWALI10". */
export function normaliseCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/** How much a code takes off an order of this many paise (never more than the order). */
export function discountFor(coupon: Pick<Coupon, "type" | "value" | "maxDiscountPaise">, subtotalPaise: number) {
  const raw = coupon.type === "PERCENT" ? Math.round((subtotalPaise * coupon.value) / 100) : coupon.value;
  const capped = coupon.maxDiscountPaise != null ? Math.min(raw, coupon.maxDiscountPaise) : raw;
  return Math.max(0, Math.min(capped, subtotalPaise));
}

export function describeCoupon(coupon: Pick<Coupon, "type" | "value" | "maxDiscountPaise" | "minOrderPaise">) {
  const off = coupon.type === "PERCENT" ? `${coupon.value}% off` : `${formatINR(coupon.value)} off`;
  const cap = coupon.type === "PERCENT" && coupon.maxDiscountPaise != null ? ` (up to ${formatINR(coupon.maxDiscountPaise)})` : "";
  const min = coupon.minOrderPaise > 0 ? ` on orders of ${formatINR(coupon.minOrderPaise)} or more` : "";
  return `${off}${cap}${min}`;
}

export type CouponCheck = { ok: true; coupon: Coupon; discountPaise: number } | { ok: false; message: string };

/** Whether a code can be used on an order of this subtotal right now, and for how much. */
export async function checkCoupon(code: string, subtotalPaise: number, now = new Date()): Promise<CouponCheck> {
  const normalised = normaliseCode(code);
  if (!normalised) return { ok: false, message: "Enter a discount code." };
  const coupon = await prisma.coupon.findUnique({ where: { code: normalised } });
  if (!coupon || !coupon.isActive) return { ok: false, message: "That code isn’t valid." };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, message: "That code isn’t active yet." };
  if (coupon.endsAt && coupon.endsAt < now) return { ok: false, message: "That code has expired." };
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return { ok: false, message: "That code has been fully used." };
  if (subtotalPaise < coupon.minOrderPaise) return { ok: false, message: `That code works on orders of ${formatINR(coupon.minOrderPaise)} or more.` };
  return { ok: true, coupon, discountPaise: discountFor(coupon, subtotalPaise) };
}
