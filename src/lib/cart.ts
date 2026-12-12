import { cookies } from "next/headers";
import { getCustomer } from "@/lib/account/session";
import { prisma } from "@/lib/prisma";

export const CART_SESSION_COOKIE = "sarvalaya_cart";
/** The last order request placed in this browser, so only it can open that thank-you page. */
export const LAST_ORDER_COOKIE = "sarvalaya_last_order";

const thirtyDays = 60 * 60 * 24 * 30;

export async function getCartCount() {
  const sessionId = (await cookies()).get(CART_SESSION_COOKIE)?.value;
  if (!sessionId) return 0;

  const cart = await prisma.cart.findUnique({
    where: { sessionId },
    select: { items: { select: { quantity: true } } },
  });

  return cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
}

export async function getOrCreateCart() {
  const jar = await cookies();
  const existingId = jar.get(CART_SESSION_COOKIE)?.value;

  if (existingId) {
    const existing = await prisma.cart.findUnique({ where: { sessionId: existingId } });
    if (existing) return existing;
  }

  const sessionId = existingId ?? crypto.randomUUID();
  const cart = await prisma.cart.create({ data: { sessionId } });

  jar.set(CART_SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: thirtyDays,
  });

  return cart;
}

export async function getCartLines() {
  const sessionId = (await cookies()).get(CART_SESSION_COOKIE)?.value;
  if (!sessionId) return [];

  const cart = await prisma.cart.findUnique({
    where: { sessionId },
    include: {
      items: {
        include: {
          product: {
            include: { images: { where: { variantId: null }, orderBy: { sortOrder: "asc" }, take: 1 }, _count: { select: { variants: true } } },
          },
          variant: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } },
        },
        orderBy: { id: "asc" },
      },
    },
  });

  // Price and stock are the chosen size's; the size is named only when the piece has several.
  return (cart?.items ?? []).map((item) => ({
    ...item,
    size: item.product._count.variants > 1 ? item.variant.sizeLabel : null,
    unitPricePaise: item.variant.pricePaise,
    stock: item.variant.stock,
    image: item.variant.images[0] ?? item.product.images[0] ?? null,
  }));
}

/** An order request for its thank-you page, but only in the browser that placed it. */
/**
 * An order this visitor may see: the one just placed in this browser, or any order of the
 * signed-in customer's.
 */
export async function getOwnOrder(number: string) {
  const placedHere = (await cookies()).get(LAST_ORDER_COOKIE)?.value === number;
  const customer = placedHere ? null : await getCustomer();
  if (!placedHere && !customer) return null;
  return prisma.order.findFirst({
    where: { number, ...(placedHere ? {} : { customerId: customer!.id }) },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
      },
    },
  });
}
