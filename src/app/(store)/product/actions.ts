"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrCreateCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

const purchaseSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  /** The size; may be left out for a piece that comes in one size (e.g. from a shop card). */
  variant: z.string().max(40).default(""),
  quantity: z.coerce.number().int().min(1).max(99),
  intent: z.enum(["add", "buy"]),
});

export type PurchaseState = {
  ok: boolean;
  message: string;
};

export async function submitPurchase(_previous: PurchaseState | null, formData: FormData): Promise<PurchaseState> {
  const parsed = purchaseSchema.safeParse({
    slug: formData.get("slug"),
    variant: formData.get("variant") ?? "",
    quantity: formData.get("quantity"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Choose a quantity between 1 and 99." };
  }

  const { slug, variant: variantId, quantity, intent } = parsed.data;
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, sizeLabel: true, stock: true } } },
  });

  if (!product || product.variants.length === 0) {
    return { ok: false, message: "This piece is no longer available." };
  }

  const variant = variantId ? product.variants.find((option) => option.id === variantId) : product.variants.length === 1 ? product.variants[0] : null;
  if (!variant) {
    return { ok: false, message: variantId ? "That size is no longer available. Please choose another." : "Please choose a size." };
  }
  const label = product.variants.length > 1 ? `${product.name} (${variant.sizeLabel})` : product.name;

  if (variant.stock <= 0) {
    return { ok: false, message: `${label} is sold out.` };
  }

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    select: { quantity: true },
  });
  const nextQuantity = (existing?.quantity ?? 0) + quantity;

  if (nextQuantity > variant.stock) {
    return { ok: false, message: `Only ${variant.stock} left${existing ? `, and ${existing.quantity} already in your cart` : ""}.` };
  }

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    update: { quantity: nextQuantity },
    create: { cartId: cart.id, productId: product.id, variantId: variant.id, quantity },
  });

  revalidatePath("/", "layout");
  revalidatePath("/cart");

  if (intent === "buy") {
    redirect("/cart");
  }

  return { ok: true, message: `${label} added to cart.` };
}

const stockAlertSchema = z.object({
  slug: z.string().trim().min(1).max(120),
  name: z.string().trim().max(120),
  // Indian mobile numbers: 10 digits starting 6–9, with an optional +91 or 0 in front.
  phone: z
    .string()
    .transform((value) => value.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^(?:\+91|0)?[6-9]\d{9}$/, "Please enter a 10-digit mobile number.")),
});

export type StockAlertState = { ok: boolean; message: string; phone?: string };

/**
 * "Tell me when it is back": saves a phone number against a sold-out piece for the family to
 * call. Asking twice with the same number is fine (it is saved once).
 */
export async function requestStockAlert(_previous: StockAlertState | null, formData: FormData): Promise<StockAlertState> {
  // A field people never see; bots that fill in every field are quietly ignored.
  if (String(formData.get("website") ?? "") !== "") return { ok: true, message: "Thank you. We will call you when it is back." };

  const parsed = stockAlertSchema.safeParse({
    slug: formData.get("slug"),
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your number.", phone: String(formData.get("phone") ?? "") };
  }

  const product = await prisma.product.findFirst({ where: { slug: parsed.data.slug, isActive: true }, select: { id: true, name: true } });
  if (!product) return { ok: false, message: "This piece is no longer offered." };

  // Keep the last 10 digits, so +91 98…, 098… and 98… are the same number.
  const phone = parsed.data.phone.slice(-10);
  await prisma.stockAlert.upsert({
    where: { productId_phone: { productId: product.id, phone } },
    update: { name: parsed.data.name || undefined, notifiedAt: null },
    create: { productId: product.id, phone, name: parsed.data.name || null },
  });

  return { ok: true, message: `Thank you. We will call you on the number ending ${phone.slice(-4)} when ${product.name} is back.` };
}
