import { cacheLife, cacheTag } from "next/cache";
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

export function describeCoupon(coupon: Pick<Coupon, "type" | "value" | "maxDiscountPaise" | "minOrderPaise"> & { firstOrderOnly?: boolean }) {
  const off = coupon.type === "PERCENT" ? `${coupon.value}% off` : `${formatINR(coupon.value)} off`;
  const cap = coupon.type === "PERCENT" && coupon.maxDiscountPaise != null ? ` (up to ${formatINR(coupon.maxDiscountPaise)})` : "";
  const min = coupon.minOrderPaise > 0 ? formatINR(coupon.minOrderPaise) : null;
  // "10% off your first order of ₹999 or more", or "… on orders of ₹999 or more".
  const which = coupon.firstOrderOnly ? ` your first order${min ? ` of ${min} or more` : ""}` : min ? ` on orders of ${min} or more` : "";
  return `${off}${cap}${which}`;
}

/** Who is ordering, for codes that are only for a first order. Any of them may be missing. */
export type Buyer = { customerId?: string | null; phone?: string | null; email?: string | null };

/**
 * Whether this account, mobile number or email has ordered before. Cancelled and refunded
 * orders don't count, so a customer whose first order fell through can still use the code.
 */
export async function hasOrderedBefore(buyer: Buyer) {
  const customerId = buyer.customerId || null;
  const phone = buyer.phone || null;
  const email = buyer.email?.trim().toLowerCase() || null;
  if (!customerId && !phone && !email) return false;
  const rows = await prisma.$queryRaw<{ found: number }[]>`
    SELECT 1 AS found FROM "Order"
    WHERE status NOT IN ('CANCELLED', 'REFUNDED')
      AND (
        ("customerId" IS NOT NULL AND "customerId" = ${customerId})
        OR ("addressSnapshot"->>'phone' = ${phone})
        OR (lower("addressSnapshot"->>'email') = ${email})
      )
    LIMIT 1`;
  return rows.length > 0;
}

/** `unknown` is set when no such code is switched on: what someone guessing codes would mostly see. */
export type CouponCheck = { ok: true; coupon: Coupon; discountPaise: number } | { ok: false; message: string; unknown?: boolean };

/** Whether a code can be used on an order of this subtotal right now, and for how much. */
export async function checkCoupon(code: string, subtotalPaise: number, buyer: Buyer = {}, now = new Date()): Promise<CouponCheck> {
  const normalised = normaliseCode(code);
  if (!normalised) return { ok: false, message: "Enter a discount code." };
  const coupon = await prisma.coupon.findUnique({ where: { code: normalised } });
  if (!coupon || !coupon.isActive) return { ok: false, message: "That code isn’t valid.", unknown: true };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, message: "That code isn’t active yet." };
  if (coupon.endsAt && coupon.endsAt < now) return { ok: false, message: "That code has expired." };
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return { ok: false, message: "That code has been fully used." };
  if (subtotalPaise < coupon.minOrderPaise) return { ok: false, message: `That code works on orders of ${formatINR(coupon.minOrderPaise)} or more.` };
  if (coupon.firstOrderOnly && (await hasOrderedBefore(buyer))) return { ok: false, message: "That code is for a first order, and there’s an earlier order with this account, mobile number or email." };
  return { ok: true, coupon, discountPaise: discountFor(coupon, subtotalPaise) };
}

/** Cache tag for codes shown on the home page. Refresh it when staff change a code. */
export const COUPONS_TAG = "coupons";

/**
 * A code to advertise on the home page, with its description, or null when it can't be used now:
 * switched off, not started, expired or used up. Checked again every few minutes.
 */
export async function getShowableCoupon(code: string): Promise<{ code: string; description: string } | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(COUPONS_TAG);
  const normalised = normaliseCode(code);
  if (!normalised) return null;
  const coupon = await prisma.coupon.findUnique({ where: { code: normalised } });
  const now = new Date();
  if (!coupon || !coupon.isActive) return null;
  if ((coupon.startsAt && coupon.startsAt > now) || (coupon.endsAt && coupon.endsAt < now)) return null;
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return null;
  return { code: coupon.code, description: describeCoupon(coupon) };
}
