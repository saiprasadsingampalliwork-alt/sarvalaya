"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { CATALOG_TAG } from "@/lib/catalog";
import { readContact, stepRules, type Method, type OrderStep } from "@/lib/admin/orders";
import { emailCustomerAboutOrder, type OrderEmailKind } from "@/lib/email/order-emails";
import { whatsappCustomerAboutOrder } from "@/lib/whatsapp/order-messages";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { syncProductSummary, withSize } from "@/lib/variants";

export type OrderActionState = { ok: boolean; message: string };

/** Thrown inside a transaction to stop it with a message for the person using the panel. */
class StepError extends Error {}

const stepSchema = z.object({
  number: z.string().trim().min(1).max(40),
  step: z.enum(["confirm", "pack", "ship", "deliver", "cancel"]),
  /** Delivery charge agreed on the call, in rupees (confirm only, delivery orders only). */
  shipping: z.union([z.literal(""), z.coerce.number().min(0).max(100_000)]).optional(),
  courier: z.string().trim().max(80).optional(),
  tracking: z.string().trim().max(80).optional(),
  note: z.string().trim().max(1000).optional(),
});

const doneMessage: Record<OrderStep, string> = {
  confirm: "Order confirmed. Its pieces are now taken out of stock.",
  pack: "Marked as packed.",
  ship: "Marked as shipped.",
  deliver: "Marked as done.",
  cancel: "Order cancelled.",
};

/** Moves an order one step along (or cancels it), keeping stock in step with it. */
export async function advanceOrder(_previous: OrderActionState | null, formData: FormData): Promise<OrderActionState> {
  const staff = await requireSection("orders");
  const parsed = stepSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: "Please check the details and try again." };

  const { number, step, shipping, courier, tracking, note } = parsed.data;
  const rule = stepRules[step];
  if (step === "cancel" && !note) return { ok: false, message: "Please write why the order is cancelled." };

  let stockChanged = false;
  let method = "delivery" as Method;
  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { number },
        select: { id: true, status: true, subtotalPaise: true, shippingPaise: true, discountPaise: true, couponCode: true, stockDeductedAt: true, addressSnapshot: true, items: { select: { productId: true, variantId: true, quantity: true, nameSnapshot: true, sizeSnapshot: true } } },
      });
      if (!order) throw new StepError("This order no longer exists.");
      if (!rule.from.includes(order.status)) throw new StepError("Someone has already changed this order. The page now shows where it stands.");

      method = readContact(order.addressSnapshot).method;
      if (step === "ship" && method === "pickup") throw new StepError("A store pickup isn’t shipped. Mark it collected instead.");

      const data: Parameters<typeof tx.order.updateMany>[0]["data"] = { status: rule.to };

      if (step === "confirm") {
        if (method === "delivery" && typeof shipping === "number") {
          const shippingPaise = Math.round(shipping * 100);
          data.shippingPaise = shippingPaise;
          data.totalPaise = order.subtotalPaise - order.discountPaise + shippingPaise;
        }
        if (!order.stockDeductedAt) {
          for (const item of order.items) {
            const name = withSize(item.nameSnapshot, item.sizeSnapshot);
            if (!item.variantId) throw new StepError(`${name} is no longer sold in that size. Call the customer to change the order, or cancel it.`);
            // Only take stock that is there; two orders can't both take the last piece.
            const taken = await tx.productVariant.updateMany({ where: { id: item.variantId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
            if (taken.count === 0) {
              const variant = await tx.productVariant.findUnique({ where: { id: item.variantId }, select: { stock: true } });
              throw new StepError(`Not enough stock of ${name}: the order needs ${item.quantity}, ${variant?.stock ?? 0} left. Update the stock first, or call the customer to change the order.`);
            }
          }
          for (const productId of new Set(order.items.map((item) => item.productId))) await syncProductSummary(tx, productId);
          data.stockDeductedAt = new Date();
          stockChanged = true;
        }
      }

      if (step === "cancel" && order.stockDeductedAt) {
        // Back into each size; a size removed since then can't take its pieces back.
        for (const item of order.items) {
          if (item.variantId) await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: { increment: item.quantity } } });
        }
        for (const productId of new Set(order.items.map((item) => item.productId))) await syncProductSummary(tx, productId);
        data.stockDeductedAt = null;
        stockChanged = true;
      }

      if (step === "cancel" && order.couponCode) {
        // Give the discount code's use back, so a code limited to a number of uses isn't used up by
        // orders that never went ahead.
        await tx.coupon.updateMany({ where: { code: order.couponCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
      }

      if (step === "ship") {
        data.courier = courier || null;
        data.trackingNumber = tracking || null;
      }

      // Only if nobody changed it since it was read above.
      const updated = await tx.order.updateMany({ where: { id: order.id, status: order.status }, data });
      if (updated.count === 0) throw new StepError("Someone has already changed this order. The page now shows where it stands.");

      const details = [
        step === "confirm" && method === "delivery" && typeof shipping === "number" ? `Delivery charge ₹${shipping}` : null,
        step === "ship" && (courier || tracking) ? [courier, tracking].filter(Boolean).join(" · ") : null,
        note || null,
      ].filter(Boolean);
      await tx.orderEvent.create({ data: { orderId: order.id, staffId: staff.id, status: rule.to, note: details.length ? details.join("\n") : null } });
    });
  } catch (error) {
    if (error instanceof StepError) {
      revalidatePath(`/admin/orders/${number}`);
      return { ok: false, message: error.message };
    }
    throw error;
  }

  if (stockChanged) updateTag(CATALOG_TAG);
  // The customer hears about each step (by email and WhatsApp), except "packed" on a delivery order (shipping follows).
  const emails: Record<OrderStep, OrderEmailKind | null> = { confirm: "confirmed", pack: method === "pickup" ? "ready" : null, ship: "shipped", deliver: "delivered", cancel: "cancelled" };
  const email = emails[step];
  if (email) after(() => Promise.all([emailCustomerAboutOrder(number, email), whatsappCustomerAboutOrder(number, email)]));
  revalidatePath("/admin", "layout");
  return { ok: true, message: doneMessage[step] };
}

const noteSchema = z.object({ number: z.string().trim().min(1).max(40), note: z.string().trim().min(1, "Write a note first.").max(1000) });

/** Adds a note to the order's history, e.g. what was agreed on the call. */
export async function addOrderNote(_previous: OrderActionState | null, formData: FormData): Promise<OrderActionState> {
  const staff = await requireSection("orders");
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Write a note first." };

  const order = await prisma.order.findUnique({ where: { number: parsed.data.number }, select: { id: true } });
  if (!order) return { ok: false, message: "This order no longer exists." };

  await prisma.orderEvent.create({ data: { orderId: order.id, staffId: staff.id, note: parsed.data.note } });
  revalidatePath(`/admin/orders/${parsed.data.number}`);
  return { ok: true, message: "Note added." };
}
