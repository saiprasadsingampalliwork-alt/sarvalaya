import type { OrderStatus } from "@/generated/prisma/client";

/**
 * How an order moves through the shop, as the staff panel shows it.
 *
 * Today every order is a request: the customer leaves their details, the family calls them to
 * agree the delivery charge (or a pickup time) and how they will pay, then confirms the order.
 * Confirming takes the pieces out of stock; cancelling a confirmed order puts them back.
 *
 *   New (call the customer) → Confirmed → Packed / Ready to collect → Shipped → Delivered / Collected
 *
 * Online payment (PENDING_PAYMENT, PAID) and refunds (REFUNDED) come later, once the client
 * chooses payment options; their labels are here so such orders still display correctly.
 */

export type Method = "delivery" | "pickup";

/** What the checkout saved about the customer, as stored on the order. */
export type OrderContact = {
  name: string;
  phone: string;
  email: string | null;
  method: Method;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  note: string | null;
  deliveryFree: boolean;
};

export function readContact(snapshot: unknown): OrderContact {
  const value = (snapshot && typeof snapshot === "object" ? snapshot : {}) as Record<string, unknown>;
  const text = (key: string) => (typeof value[key] === "string" && value[key] ? (value[key] as string) : null);
  return {
    name: text("name") ?? "Unknown",
    phone: text("phone") ?? "",
    email: text("email"),
    method: value.method === "pickup" ? "pickup" : "delivery",
    address: text("address"),
    city: text("city"),
    state: text("state"),
    pincode: text("pincode"),
    note: text("note"),
    deliveryFree: value.deliveryFree === true,
  };
}

/** The 10-digit Indian mobile number, without +91 or a leading 0. */
export function localMobile(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function telHref(phone: string) {
  return `tel:+91${localMobile(phone)}`;
}

export function whatsappHref(phone: string, message: string) {
  return `https://wa.me/91${localMobile(phone)}?text=${encodeURIComponent(message)}`;
}

export function statusLabel(status: OrderStatus, method: Method = "delivery") {
  switch (status) {
    case "COD_PENDING":
      return "New: call the customer";
    case "PENDING_PAYMENT":
      return "Awaiting payment";
    case "PAID":
      return "Paid: to confirm";
    case "CONFIRMED":
      return "Confirmed: to pack";
    case "PACKED":
      return method === "pickup" ? "Ready to collect" : "Packed: to ship";
    case "SHIPPED":
      return "Shipped";
    case "DELIVERED":
      return method === "pickup" ? "Collected" : "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
  }
}

/** Colour family for a status badge: needs action now, in progress, finished, or stopped. */
export function statusTone(status: OrderStatus): "action" | "progress" | "done" | "stopped" {
  if (status === "COD_PENDING" || status === "PAID") return "action";
  if (status === "DELIVERED") return "done";
  if (status === "CANCELLED" || status === "REFUNDED") return "stopped";
  return "progress";
}

/** The order list's tabs, in the order work happens. */
export const orderTabs = [
  { key: "to-call", label: "To call", statuses: ["COD_PENDING", "PAID"] },
  { key: "to-pack", label: "To pack", statuses: ["CONFIRMED"] },
  { key: "to-send", label: "To ship or hand over", statuses: ["PACKED"] },
  { key: "shipped", label: "Shipped", statuses: ["SHIPPED"] },
  { key: "done", label: "Done", statuses: ["DELIVERED"] },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED", "REFUNDED"] },
  { key: "all", label: "All", statuses: null },
] as const satisfies readonly { key: string; label: string; statuses: readonly OrderStatus[] | null }[];

export type OrderTabKey = (typeof orderTabs)[number]["key"];

export function findTab(key: string | undefined) {
  return orderTabs.find((tab) => tab.key === key) ?? orderTabs[0];
}

/** The steps staff can take from each status. */
export type OrderStep = "confirm" | "pack" | "ship" | "deliver" | "cancel";

export function nextSteps(status: OrderStatus, method: Method): OrderStep[] {
  switch (status) {
    case "COD_PENDING":
    case "PAID":
      return ["confirm", "cancel"];
    case "CONFIRMED":
      return ["pack", "cancel"];
    case "PACKED":
      return method === "pickup" ? ["deliver", "cancel"] : ["ship", "cancel"];
    case "SHIPPED":
      return ["deliver"];
    default:
      return [];
  }
}

/** The status each step moves an order to, and which statuses it may start from. */
export const stepRules: Record<OrderStep, { to: OrderStatus; from: OrderStatus[] }> = {
  confirm: { to: "CONFIRMED", from: ["COD_PENDING", "PAID"] },
  pack: { to: "PACKED", from: ["CONFIRMED"] },
  ship: { to: "SHIPPED", from: ["PACKED"] },
  deliver: { to: "DELIVERED", from: ["PACKED", "SHIPPED"] },
  cancel: { to: "CANCELLED", from: ["COD_PENDING", "PAID", "CONFIRMED", "PACKED"] },
};

export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(date);
}
