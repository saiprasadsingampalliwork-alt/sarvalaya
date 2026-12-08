import { cookies } from "next/headers";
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
            include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } },
          },
        },
        orderBy: { id: "asc" },
      },
    },
  });

  return cart?.items ?? [];
}

/** An order request for its thank-you page, but only in the browser that placed it. */
export async function getOwnOrder(number: string) {
  if ((await cookies()).get(LAST_ORDER_COOKIE)?.value !== number) return null;
  return prisma.order.findUnique({
    where: { number },
    include: {
      items: {
        orderBy: { id: "asc" },
        include: { product: { select: { slug: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
      },
    },
  });
}
