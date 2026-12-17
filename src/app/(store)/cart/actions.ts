"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { startCouponTry, tooManyCodesMessage } from "@/lib/coupon-attempts";
import { checkCoupon, type Buyer, type CouponCheck } from "@/lib/coupons";
import { emailCustomerAboutOrder, emailShopAboutNewOrder } from "@/lib/email/order-emails";
import { formatINR } from "@/lib/format-inr";
import { readSettings } from "@/lib/settings";
import { withSize } from "@/lib/variants";
import { CART_SESSION_COOKIE, LAST_ORDER_COOKIE, getCartLines } from "@/lib/cart";
import { getCustomer } from "@/lib/account/session";
import { mobileSchema } from "@/lib/phone";
import { agreeToOffersQuietly } from "@/lib/whatsapp/contacts";
import { whatsappCustomerAboutOrder } from "@/lib/whatsapp/order-messages";
import { prisma } from "@/lib/prisma";

/** Finds a line in this visitor's own cart, so nobody can change someone else's cart by id. */
async function ownLine(itemId: string) {
  const sessionId = (await cookies()).get(CART_SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  return prisma.cartItem.findFirst({
    where: { id: itemId, cart: { sessionId } },
    select: { id: true, variant: { select: { stock: true } } },
  });
}

/** Checks a code, counting it towards this visitor's limit on wrong codes (see coupon-attempts). */
async function checkCouponLimited(code: string, subtotalPaise: number, buyer: Buyer): Promise<CouponCheck> {
  const attempt = await startCouponTry();
  if (attempt.blocked) return { ok: false, message: tooManyCodesMessage };
  const result = await checkCoupon(code, subtotalPaise, buyer);
  await attempt.finish(!result.ok && Boolean(result.unknown));
  return result;
}

function refresh() {
  // The header's cart count is in the layout, so refresh that along with the cart.
  revalidatePath("/", "layout");
  revalidatePath("/cart");
}

/** Sets a line's quantity, kept between 1 and what is in stock. */
export async function setLineQuantity(itemId: string, quantity: number) {
  const line = await ownLine(itemId);
  if (!line) return;
  const next = Math.max(1, Math.min(Math.floor(quantity) || 1, line.variant.stock, 99));
  await prisma.cartItem.update({ where: { id: line.id }, data: { quantity: next } });
  refresh();
}

export async function removeLine(itemId: string) {
  const line = await ownLine(itemId);
  if (!line) return;
  await prisma.cartItem.delete({ where: { id: line.id } });
  refresh();
}

const orderSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  phone: mobileSchema,
  email: z.union([z.literal(""), z.string().trim().email("Please check the email address.").max(200)]),
  note: z.string().trim().max(500),
  /** Delivered to the customer, or collected from the store in Vizag. */
  method: z.enum(["delivery", "pickup"], { message: "Please choose delivery or store pickup." }),
});

// Only checked for delivery; a store pickup needs no address.
const addressSchema = z.object({
  address: z.string().trim().min(8, "Please enter the full delivery address.").max(500),
  city: z.string().trim().min(2, "Please enter the town or city.").max(80),
  state: z.string().trim().min(2, "Please enter the state.").max(80),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Please enter a 6-digit pincode."),
});

type OrderField = keyof z.infer<typeof orderSchema> | keyof z.infer<typeof addressSchema>;

export type OrderRequestState = {
  message: string;
  errors: Partial<Record<OrderField, string>>;
  /** What was typed, so the form keeps it after an error. */
  values: Partial<Record<OrderField | "whatsappOffers", string>>;
};

/** A short, hard-to-guess order number such as SV-261205-K7Q2XM. */
function orderNumber() {
  const now = new Date();
  const date = [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("");
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return `SV-${date}-${Array.from(bytes, (b) => letters[b % letters.length]).join("")}`;
}

/**
 * Saves the cart as an order request, for delivery or for pickup at the store. Nothing is paid
 * here: the family calls the customer to confirm the price, delivery charge (or when the order
 * is ready to collect) and how they will pay. Until online payment is added the
 * order is stored as cash-on-delivery, awaiting that call (COD_PENDING).
 */
export async function placeOrderRequest(_previous: OrderRequestState | null, formData: FormData): Promise<OrderRequestState> {
  const values = Object.fromEntries(
    (["name", "phone", "email", "address", "city", "state", "pincode", "note", "method", "whatsappOffers"] as const).map((key) => [key, String(formData.get(key) ?? "")]),
  ) as Record<OrderField | "whatsappOffers", string>;

  const parsed = orderSchema.safeParse(values);
  const pickup = values.method === "pickup";
  const parsedAddress = pickup ? null : addressSchema.safeParse(values);
  if (!parsed.success || (parsedAddress && !parsedAddress.success)) {
    const errors: OrderRequestState["errors"] = {};
    for (const issue of [...(parsed.error?.issues ?? []), ...(parsedAddress?.error?.issues ?? [])]) {
      const field = issue.path[0] as OrderField;
      errors[field] ??= issue.message;
    }
    return { message: "Please check the highlighted details.", errors, values };
  }

  const lines = await getCartLines();
  if (lines.length === 0) {
    return { message: "Your cart is empty. Add something before placing an order.", errors: {}, values };
  }

  const unavailable = lines.find((line) => !line.product.isActive || line.stock < line.quantity);
  if (unavailable) {
    const left = unavailable.product.isActive ? unavailable.stock : 0;
    const name = withSize(unavailable.product.name, unavailable.size);
    return {
      message: left > 0 ? `Only ${left} of ${name} left. Please change the quantity in your cart.` : `${name} is no longer available. Please remove it from your cart.`,
      errors: {},
      values,
    };
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.unitPricePaise * line.quantity, 0);
  const { business } = await readSettings();
  // Pickup is free. Delivery is free above the threshold; otherwise the charge is agreed on the
  // call, so 0 for now.
  const shippingPaise = 0;
  const { name, phone, email, note, method } = parsed.data;
  const where = parsedAddress?.data ?? null;
  const number = orderNumber();

  // Signed-in customers find the order in their account.
  const customer = await getCustomer();

  // A discount code applied at checkout is checked again here, as it may have run out since. A
  // first-order code is checked against the account and the mobile number and email given here.
  const code = String(formData.get("coupon") ?? "");
  const coupon = code ? await checkCouponLimited(code.slice(0, 40), subtotalPaise, { customerId: customer?.id, phone, email }) : null;
  if (coupon && !coupon.ok) return { message: `The discount code can’t be used: ${coupon.message} Remove it to place the order without it.`, errors: {}, values };
  const discountPaise = coupon?.ok ? coupon.discountPaise : 0;

  const placed = await prisma.$transaction(async (tx) => {
    if (coupon?.ok) {
      // Counted only if uses are still left, so two orders at once can't overshoot the limit.
      const { maxUses, id } = coupon.coupon;
      const used = await tx.coupon.updateMany({ where: { id, ...(maxUses != null ? { usedCount: { lt: maxUses } } : {}) }, data: { usedCount: { increment: 1 } } });
      if (used.count === 0) return false;
    }
    await tx.order.create({
      data: {
        number,
        customerId: customer?.id ?? null,
        status: "COD_PENDING",
        paymentMethod: "COD",
        subtotalPaise,
        shippingPaise,
        couponCode: coupon?.ok ? coupon.coupon.code : null,
        discountPaise,
        totalPaise: subtotalPaise - discountPaise + shippingPaise,
        addressSnapshot: {
          name,
          phone,
          email: email || null,
          method,
          address: where?.address ?? null,
          city: where?.city ?? null,
          state: where?.state ?? null,
          pincode: where?.pincode ?? null,
          note: note || null,
          deliveryFree: method === "pickup" || subtotalPaise >= business.freeShippingThresholdPaise,
        },
        items: {
          create: lines.map((line) => ({
            productId: line.product.id,
            variantId: line.variantId,
            nameSnapshot: line.product.name,
            sizeSnapshot: line.size,
            unitPricePaise: line.unitPricePaise,
            quantity: line.quantity,
          })),
        },
      },
    });
    await tx.cartItem.deleteMany({ where: { cartId: lines[0].cartId } });
    return true;
  });
  if (!placed) return { message: "The discount code has just been fully used. Remove it to place the order without it.", errors: {}, values };

  // Only when the box was ticked; leaving it unticked doesn't undo an earlier yes.
  if (values.whatsappOffers === "on") await agreeToOffersQuietly(phone, name, "checkout");

  // Sent once the customer is on the thank-you page, so a slow mail or WhatsApp server never
  // holds them up.
  after(() => Promise.all([emailCustomerAboutOrder(number, "received"), emailShopAboutNewOrder(number), whatsappCustomerAboutOrder(number, "received")]));

  // Only this browser may open the thank-you page for this order.
  (await cookies()).set(LAST_ORDER_COOKIE, number, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  refresh();
  redirect(`/order/${number}`);
}

export type CouponResult = { ok: boolean; message: string; code?: string; discountPaise?: number };

/** Checks a discount code against the cart, for the checkout summary. Nothing is used up yet. */
export async function applyCoupon(code: string): Promise<CouponResult> {
  const lines = await getCartLines();
  const subtotalPaise = lines.reduce((sum, line) => sum + line.unitPricePaise * line.quantity, 0);
  // Signed in, a first-order code is checked against the account now; otherwise when ordering,
  // once the mobile number and email are known.
  const customer = await getCustomer();
  const result = await checkCouponLimited(code.slice(0, 40), subtotalPaise, customer ? { customerId: customer.id, phone: customer.phone, email: customer.email } : {});
  if (!result.ok) return { ok: false, message: result.message };
  const later = result.coupon.firstOrderOnly && !customer ? " It’s for a first order, checked when you place the order." : "";
  return { ok: true, message: `${result.coupon.code} applied: ${formatINR(result.discountPaise)} off.${later}`, code: result.coupon.code, discountPaise: result.discountPaise };
}
