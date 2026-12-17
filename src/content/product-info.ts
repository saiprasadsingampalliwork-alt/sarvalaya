import type { BusinessSettings } from "@/lib/settings";
import { formatINR } from "@/lib/format-inr";

export const careParagraphs = [
  "Dust with a soft dry cloth. A mild brass polish a few times a year is enough.",
  "Wipe with a dry cloth after aarti. Polish lightly when the shine dulls, and never soak the murti.",
];

type Rules = Pick<BusinessSettings, "freeShippingThresholdPaise" | "damageClaimWindowHours" | "returnWindowDays" | "codEnabled" | "dispatchDays">;

const dispatched = (business: Rules) => (business.dispatchDays ? `Dispatched in ${business.dispatchDays} day${business.dispatchDays === 1 ? "" : "s"}.` : null);
const freeDelivery = (business: Rules) => (business.freeShippingThresholdPaise === 0 ? "Free delivery on every order" : `Free delivery above ${formatINR(business.freeShippingThresholdPaise)}`);

export function deliveryParagraphs(business: Rules) {
  const lines = [
    `${dispatched(business) ?? ""} Metro cities in 4–6 days, and other pin codes in 6–8 days.`.trim(),
    `${freeDelivery(business)}.`,
    `Write to us within ${business.damageClaimWindowHours} hours with a photo of the packing and the piece. We replace it or refund the order.`,
  ];

  if (business.returnWindowDays == null) {
    // TODO_CONFIRM: matches the Returns & refunds page until the family sets a return window.
    lines.push("Change-of-mind returns aren’t accepted, as idols and pooja items are sacred and personal. Call us before ordering if you are unsure about a size or finish.");
  } else {
    lines.push(`Change-of-mind returns are accepted within ${business.returnWindowDays} days.`);
  }

  return lines;
}

export type ProductPromise = { icon: string; title: string; text: string };

/** Short service promises shown under the buy buttons. Built from business settings. */
export function productPromises(business: Rules): ProductPromise[] {
  return [
    {
      icon: "delivery",
      title: freeDelivery(business),
      text: dispatched(business) ?? "Carefully packed and tracked.",
    },
    {
      icon: "returns",
      title: "Damage covered",
      text: `Tell us within ${business.damageClaimWindowHours} hours for a replacement or refund.`,
    },
    { icon: "package", title: "Safely packed", text: "Wrapped to arrive unharmed." },
    // There is no online payment yet: the price and payment are agreed on the confirmation call.
    // TODO_CONFIRM wording; switch back to card and net banking lines once online payment is added.
    {
      icon: "phone",
      title: "No payment now",
      text: business.codEnabled ? "We call to confirm. Pay by UPI, cash on delivery or at the store." : "We call to confirm. Pay by UPI or at the store.",
    },
  ];
}
