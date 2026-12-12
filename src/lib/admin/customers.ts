import type { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { localMobile, readContact } from "./orders";

/**
 * Customers don't sign up yet, so a customer is everyone who ordered with the same mobile
 * number. Their name, email and city come from their latest order.
 */
export type CustomerSummary = {
  phone: string;
  name: string;
  email: string | null;
  city: string | null;
  orders: number;
  spentPaise: number;
  firstOrderAt: Date;
  lastOrderAt: Date;
  lastStatus: OrderStatus;
};

const notSpent: OrderStatus[] = ["CANCELLED", "REFUNDED"];

export async function listCustomers(): Promise<CustomerSummary[]> {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    select: { totalPaise: true, status: true, createdAt: true, addressSnapshot: true },
  });
  const byPhone = new Map<string, CustomerSummary>();
  for (const order of orders) {
    const contact = readContact(order.addressSnapshot);
    const phone = localMobile(contact.phone);
    if (!phone) continue;
    const spent = notSpent.includes(order.status) ? 0 : order.totalPaise;
    const known = byPhone.get(phone);
    if (known) {
      known.orders += 1;
      known.spentPaise += spent;
      known.firstOrderAt = order.createdAt;
      known.email ??= contact.email;
      known.city ??= contact.city;
    } else {
      byPhone.set(phone, {
        phone,
        name: contact.name,
        email: contact.email,
        city: contact.city,
        orders: 1,
        spentPaise: spent,
        firstOrderAt: order.createdAt,
        lastOrderAt: order.createdAt,
        lastStatus: order.status,
      });
    }
  }
  return [...byPhone.values()];
}

/** One customer's orders, newest first (matched on the last 10 digits of the phone). */
export async function customerOrders(phone: string) {
  const digits = localMobile(phone);
  if (digits.length !== 10) return [];
  const orders = await prisma.order.findMany({
    where: { addressSnapshot: { path: ["phone"], string_contains: digits } },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { nameSnapshot: true, sizeSnapshot: true, quantity: true } } },
  });
  return orders.filter((order) => localMobile(readContact(order.addressSnapshot).phone) === digits);
}
