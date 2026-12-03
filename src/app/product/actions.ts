"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getOrCreateCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";

const purchaseSchema = z.object({
  slug: z.string().trim().min(1).max(120),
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
    quantity: formData.get("quantity"),
    intent: formData.get("intent"),
  });

  if (!parsed.success) {
    return { ok: false, message: "Choose a quantity between 1 and 99." };
  }

  const { slug, quantity, intent } = parsed.data;
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    select: { id: true, name: true, slug: true, stock: true },
  });

  if (!product) {
    return { ok: false, message: "This piece is no longer available." };
  }

  if (product.stock <= 0) {
    return { ok: false, message: "This piece is sold out." };
  }

  const cart = await getOrCreateCart();
  const existing = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    select: { quantity: true },
  });
  const nextQuantity = (existing?.quantity ?? 0) + quantity;

  if (nextQuantity > product.stock) {
    return { ok: false, message: `Only ${product.stock} left.` };
  }

  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    update: { quantity: nextQuantity },
    create: { cartId: cart.id, productId: product.id, quantity },
  });

  revalidatePath("/", "layout");
  revalidatePath("/cart");

  if (intent === "buy") {
    redirect("/cart");
  }

  return { ok: true, message: `${product.name} added to cart.` };
}
