/**
 * The WhatsApp message templates the shop uses. Each one has to be created, word for word, in
 * WhatsApp Manager (business.facebook.com → WhatsApp Manager → Message templates) and approved by
 * Meta before it can be sent. The staff panel's WhatsApp page lists them to copy from.
 *
 * Meta's rules: a template can't start or end with a {{n}}, and the values filled in can't hold
 * line breaks. Utility templates are for order updates only; anything promotional is Marketing.
 *
 * TODO_CONFIRM: the wording is ours, not the client's. Go through it with them before submitting.
 */

export type TemplateSpec = {
  name: string;
  category: "Utility" | "Marketing";
  /** What it is for, for staff. */
  purpose: string;
  header?: "Image";
  body: string;
  /** Example values Meta asks for when the template is submitted. */
  samples: string[];
  buttons?: string[];
};

export const orderTemplates = {
  received: {
    name: "sarvalaya_order_received",
    category: "Utility",
    purpose: "Sent when a customer places an order request.",
    body: "Namaste {{1}}, thank you for your order request {{2}} of {{3}}. We will call you on this number to confirm the price, {{4}} and payment. There is nothing to pay yet.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM", "₹2,450", "delivery"],
  },
  confirmed: {
    name: "sarvalaya_order_confirmed",
    category: "Utility",
    purpose: "Sent when staff confirm the order after the call.",
    body: "Namaste {{1}}, your order {{2}} is confirmed. Total: {{3}}. We will message you again when it is {{4}}. Thank you for shopping with Sarvalaya.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM", "₹2,450", "on its way"],
  },
  ready: {
    name: "sarvalaya_order_ready",
    category: "Utility",
    purpose: "Sent when a pickup order is packed and ready to collect.",
    body: "Namaste {{1}}, your order {{2}} is ready to collect from our store: {{3}}. Please bring your order number with you.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM", "Sarvalaya, Rathod Square, Allipuram, Visakhapatnam"],
  },
  shipped: {
    name: "sarvalaya_order_shipped",
    category: "Utility",
    purpose: "Sent when a delivery order leaves the store.",
    body: "Namaste {{1}}, your order {{2}} is on its way. Courier: {{3}}. Tracking number: {{4}}. For any question, reply to this message.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM", "DTDC", "D12345678"],
  },
  delivered: {
    name: "sarvalaya_order_delivered",
    category: "Utility",
    purpose: "Sent when the order is delivered or collected.",
    body: "Namaste {{1}}, your order {{2}} has been {{3}}. Thank you for shopping with Sarvalaya. If anything isn't right, please reply to this message.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM", "delivered"],
  },
  cancelled: {
    name: "sarvalaya_order_cancelled",
    category: "Utility",
    purpose: "Sent when an order is cancelled.",
    body: "Namaste {{1}}, your order {{2}} has been cancelled and nothing is due for it. If you didn't expect this, please reply to this message.",
    samples: ["Lakshmi", "SV-261216-K7Q2XM"],
  },
} satisfies Record<string, TemplateSpec>;

/** Starting points for announcements. Staff can also use any other approved Marketing template. */
export const announcementTemplates: TemplateSpec[] = [
  {
    name: "sarvalaya_offer",
    category: "Marketing",
    purpose: "A short offer or festival message, with no picture.",
    body: "Namaste {{1}}, {{2}} Visit sarvalaya.in or reply to this message to order.",
    samples: ["Lakshmi", "this Diwali, get 10% off all brass diyas with code DIWALI10 until 1 November."],
    buttons: ["Quick reply: Stop offers"],
  },
  {
    name: "sarvalaya_offer_photo",
    category: "Marketing",
    purpose: "The same, with a picture above the text.",
    header: "Image",
    body: "Namaste {{1}}, {{2}} Visit sarvalaya.in or reply to this message to order.",
    samples: ["Lakshmi", "our new Ganesha idols for Ganesh Chaturthi are here, from ₹1,299."],
    buttons: ["Quick reply: Stop offers"],
  },
];

/** Replies that stop every message, or only offers ("Stop offers" is the templates' button), or restart them. */
export const stopWords = ["stop", "unsubscribe", "stop all"];
export const stopOffersWords = ["stop offers"];
export const startWords = ["start", "subscribe"];
