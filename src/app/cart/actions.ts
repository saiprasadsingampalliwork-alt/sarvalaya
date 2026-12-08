"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { business } from "@/config/business";
import { CART_SESSION_COOKIE, LAST_ORDER_COOKIE, getCartLines } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

/** Finds a line in this visitor's own cart, so nobody can change someone else's cart by id. */
async function ownLine(itemId: string) {
  const sessionId = (await cookies()).get(CART_SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  return prisma.cartItem.findFirst({
    where: { id: itemId, cart: { sessionId } },
    select: { id: true, product: { select: { stock: true } } },
  });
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
  const next = Math.max(1, Math.min(Math.floor(quantity) || 1, line.product.stock, 99));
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
  // Indian mobile numbers: 10 digits starting 6–9, with an optional +91 or 0 in front.
  phone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^(?:\+91|0)?[6-9]\d{9}$/, "Please enter a 10-digit mobile number.")),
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
  values: Partial<Record<OrderField, string>>;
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
    (["name", "phone", "email", "address", "city", "state", "pincode", "note", "method"] as const).map((key) => [key, String(formData.get(key) ?? "")]),
  ) as Record<OrderField, string>;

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

  const unavailable = lines.find((line) => !line.product.isActive || line.product.stock < line.quantity);
  if (unavailable) {
    const left = unavailable.product.isActive ? unavailable.product.stock : 0;
    return {
      message: left > 0 ? `Only ${left} of ${unavailable.product.name} left. Please change the quantity in your cart.` : `${unavailable.product.name} is no longer available. Please remove it from your cart.`,
      errors: {},
      values,
    };
  }

  const subtotalPaise = lines.reduce((sum, line) => sum + line.product.pricePaise * line.quantity, 0);
  // Pickup is free. Delivery is free above the threshold; otherwise the charge is agreed on the
  // call, so 0 for now.
  const shippingPaise = 0;
  const { name, phone, email, note, method } = parsed.data;
  const where = parsedAddress?.data ?? null;
  const number = orderNumber();

  await prisma.$transaction([
    prisma.order.create({
      data: {
        number,
        status: "COD_PENDING",
        paymentMethod: "COD",
        subtotalPaise,
        shippingPaise,
        totalPaise: subtotalPaise + shippingPaise,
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
            nameSnapshot: line.product.name,
            unitPricePaise: line.product.pricePaise,
            quantity: line.quantity,
          })),
        },
      },
    }),
    prisma.cartItem.deleteMany({ where: { cartId: lines[0].cartId } }),
  ]);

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
