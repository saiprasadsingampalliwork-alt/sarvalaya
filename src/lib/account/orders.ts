import type { OrderStatus } from "@/generated/prisma/client";

/** Where an order stands, in the customer's words (the staff panel has its own wording). */
export function customerStatus(status: OrderStatus, method: "delivery" | "pickup" = "delivery") {
  switch (status) {
    case "COD_PENDING":
    case "PAID":
    case "PENDING_PAYMENT":
      return "Received: we will call you";
    case "CONFIRMED":
      return "Confirmed";
    case "PACKED":
      return method === "pickup" ? "Ready to collect" : "Packed";
    case "SHIPPED":
      return "On its way";
    case "DELIVERED":
      return method === "pickup" ? "Collected" : "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
  }
}
