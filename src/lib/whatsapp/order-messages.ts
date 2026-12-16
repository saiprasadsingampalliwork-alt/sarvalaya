import { readContact } from "@/lib/admin/orders";
import type { OrderEmailKind } from "@/lib/email/order-emails";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { addressLines, readSettings } from "@/lib/settings";
import { hasStopped, recordOutbound, sendTemplate } from "./client";
import { orderTemplates } from "./templates";

/**
 * WhatsApp messages about an order, alongside the emails. Every order has a mobile number, so
 * every customer gets these unless their number replied STOP. Called with `after()`, so they go
 * out once the page has answered.
 */
export async function whatsappCustomerAboutOrder(number: string, kind: OrderEmailKind) {
  try {
    const order = await prisma.order.findUnique({
      where: { number },
      select: { id: true, number: true, totalPaise: true, courier: true, trackingNumber: true, addressSnapshot: true },
    });
    if (!order) return;
    const contact = readContact(order.addressSnapshot);
    if (!contact.phone || (await hasStopped(contact.phone))) return;

    const pickup = contact.method === "pickup";
    const name = contact.name.trim().split(/\s+/)[0] || "there";
    const total = formatINR(order.totalPaise);
    const values: Record<OrderEmailKind, () => Promise<string[]> | string[]> = {
      received: () => [name, order.number, total, pickup ? "when to collect it" : "delivery"],
      confirmed: () => [name, order.number, total, pickup ? "ready to collect" : "on its way"],
      ready: async () => {
        const { store } = await readSettings();
        return [name, order.number, ["Sarvalaya", ...addressLines(store)].join(", ")];
      },
      shipped: () => [name, order.number, order.courier || "Shared by phone", order.trackingNumber || "Shared by phone"],
      delivered: () => [name, order.number, pickup ? "collected" : "delivered"],
      cancelled: () => [name, order.number],
    };

    const template = orderTemplates[kind];
    const result = await sendTemplate({ to: contact.phone, template: template.name, values: await values[kind]() });
    if (result.status === "skipped") return;
    if (result.status === "sent") await recordOutbound([{ messageId: result.messageId, phone: contact.phone, kind: `order ${kind}`, orderId: order.id }]);
    // Shown in the order's history, so staff know what the customer was sent. If it doesn't reach
    // them after all, the webhook adds another note when Meta reports it.
    const note =
      result.status === "sent" ? `WhatsApp message sent: order ${kind}.` : `Couldn't send the WhatsApp message (order ${kind}): ${(result.error ?? "unknown error").replace(/[.\s]+$/, "")}. Please call them instead.`;
    await prisma.orderEvent.create({ data: { orderId: order.id, note } }).catch(() => undefined);
  } catch (error) {
    console.error(`[whatsapp] Order ${number} (${kind}):`, error);
  }
}
