import { siteUrl } from "@/config/site";
import { readContact, type OrderContact } from "@/lib/admin/orders";
import { formatINR } from "@/lib/format-inr";
import { formatMobile } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { addressLines, readSettings, type StoreSettings } from "@/lib/settings";
import { withSize } from "@/lib/variants";
import { button, escapeHtml, paragraph, renderEmail, subheading, table, type Row } from "./layout";
import { sendMail, staffAlertAddresses, type MailResult } from "./mailer";

/**
 * The emails about an order: to the customer as it moves along, and to the shop when one comes in.
 * Called with `after()`, so they go out once the page has answered.
 *
 * TODO_CONFIRM: the wording of these emails is ours, not the client's. Go through it with them.
 */

/** What happened to the order, for the customer. */
export type OrderEmailKind = "received" | "confirmed" | "ready" | "shipped" | "delivered" | "cancelled";

async function loadOrder(number: string) {
  const order = await prisma.order.findUnique({
    where: { number },
    include: { items: { orderBy: { id: "asc" } }, customer: { select: { email: true } } },
  });
  if (!order) return null;
  const contact = readContact(order.addressSnapshot);
  return { order, contact, email: contact.email ?? order.customer?.email ?? null };
}

type LoadedOrder = NonNullable<Awaited<ReturnType<typeof loadOrder>>>;

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

function orderTable({ order, contact }: LoadedOrder, { finalDelivery }: { finalDelivery: boolean }): Row[] {
  const pickup = contact.method === "pickup";
  // Once confirmed, the charge agreed on the call; before that, what the checkout showed.
  const delivery = finalDelivery || pickup ? (order.shippingPaise > 0 ? formatINR(order.shippingPaise) : "Free") : contact.deliveryFree ? "Free" : "Confirmed on call";
  return [
    ...order.items.map((item) => ({ label: withSize(item.nameSnapshot, item.sizeSnapshot), detail: `Quantity ${item.quantity}`, value: formatINR(item.unitPricePaise * item.quantity) })),
    ...(order.discountPaise > 0 ? [{ label: `Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, value: `−${formatINR(order.discountPaise)}` }] : []),
    { label: pickup ? "Store pickup" : "Delivery", value: delivery },
    { label: "Total", value: formatINR(order.totalPaise), strong: true },
  ];
}

function tableText(rows: Row[]) {
  return rows.map((row) => `${row.label}${row.detail ? ` (${row.detail})` : ""}: ${row.value}`).join("\n");
}

function deliveryAddress(contact: OrderContact) {
  return [contact.name, contact.address, [contact.city, contact.state].filter(Boolean).join(", ") + (contact.pincode ? ` ${contact.pincode}` : "")].filter((line): line is string => Boolean(line && line.trim()));
}

function storeAddress(store: StoreSettings) {
  return ["Sarvalaya", ...addressLines(store)];
}

const lines = (values: string[]) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#3a1416">${values.map(escapeHtml).join("<br>")}</p>`;

/** The customer's email for one step, or null when there is nothing to say at that step. */
function customerEmail(kind: OrderEmailKind, loaded: LoadedOrder, store: StoreSettings) {
  const { order, contact } = loaded;
  const pickup = contact.method === "pickup";
  const name = firstName(contact.name);
  const callUs = store.phone ? ` on ${store.phone}` : "";
  const orderLink = order.customerId ? `${siteUrl()}/order/${order.number}` : null;

  const parts: { subject: string; preheader: string; heading: string; intro: string[]; showOrder: boolean; finalDelivery: boolean; extraHtml?: string; extraText?: string } = (() => {
    switch (kind) {
      case "received":
        return {
          subject: `We have your order request ${order.number}`,
          preheader: `We will call you to confirm it. Nothing to pay yet.`,
          heading: `Thank you, ${name}`,
          intro: [
            `Your request ${order.number} is with us. We will call you on ${formatMobile(contact.phone)}${pickup ? " to confirm the price and payment, and again when it is ready to collect." : " to confirm the price, delivery and payment before anything is packed."}`,
            "There is nothing to pay yet.",
          ],
          showOrder: true,
          finalDelivery: false,
        };
      case "confirmed":
        return {
          subject: `Your order ${order.number} is confirmed`,
          preheader: pickup ? "We will let you know when it is ready to collect." : "We will let you know when it is on its way.",
          heading: "Your order is confirmed",
          intro: [`Thank you, ${name}. As agreed on the call, your order ${order.number} is confirmed.`, pickup ? "We will email you again when it is ready to collect from our store." : "We will email you again when it is on its way."],
          showOrder: true,
          finalDelivery: true,
        };
      case "ready":
        return {
          subject: `Your order ${order.number} is ready to collect`,
          preheader: "Come and collect it from our store.",
          heading: "Ready to collect",
          intro: [`Good news, ${name}: your order ${order.number} is ready. Please bring your order number when you come.`],
          showOrder: true,
          finalDelivery: true,
          extraHtml: subheading("Where to collect it") + lines(storeAddress(store)) + (store.hours ? paragraph(store.hours) : ""),
          extraText: `Where to collect it:\n${storeAddress(store).join("\n")}${store.hours ? `\n${store.hours}` : ""}`,
        };
      case "shipped": {
        const tracking = [order.courier, order.trackingNumber ? `tracking number ${order.trackingNumber}` : null].filter(Boolean).join(", ");
        return {
          subject: `Your order ${order.number} is on its way`,
          preheader: tracking ? `Sent with ${tracking}.` : "It has left our store.",
          heading: "Your order is on its way",
          intro: [`${name}, your order ${order.number} has left our store.`, tracking ? `It is travelling with ${tracking}.` : `For any question about the delivery, please call us${callUs}.`],
          showOrder: true,
          finalDelivery: true,
          extraHtml: subheading("Delivering to") + lines(deliveryAddress(contact)),
          extraText: `Delivering to:\n${deliveryAddress(contact).join("\n")}`,
        };
      }
      case "delivered":
        return {
          subject: pickup ? `Thank you for collecting order ${order.number}` : `Your order ${order.number} has been delivered`,
          preheader: "Thank you for shopping with Sarvalaya.",
          heading: pickup ? "Thank you for collecting your order" : "Your order has been delivered",
          intro: [`Thank you for shopping with us, ${name}. We hope your pieces bring blessings to your home.`, `If anything isn't right, please call us${callUs}.`],
          showOrder: false,
          finalDelivery: true,
        };
      case "cancelled":
        return {
          subject: `Your order ${order.number} has been cancelled`,
          preheader: "No payment is due for this order.",
          heading: "Your order has been cancelled",
          intro: [`${name}, your order ${order.number} has been cancelled, and nothing is due for it.`, `If you didn't expect this or have a question, please call us${callUs}.`],
          showOrder: false,
          finalDelivery: false,
        };
    }
  })();

  const rows = parts.showOrder ? orderTable(loaded, { finalDelivery: parts.finalDelivery }) : null;
  const html = [
    ...parts.intro.map(paragraph),
    rows ? subheading("Your order") + table(rows) : "",
    !pickup && parts.showOrder && kind !== "shipped" ? subheading("Delivering to") + lines(deliveryAddress(contact)) : "",
    pickup && kind === "received" ? subheading("Where to collect it") + lines(storeAddress(store)) : "",
    parts.extraHtml ?? "",
    orderLink ? button("See your order", orderLink) : "",
  ].join("");
  const text = [
    parts.intro.join("\n\n"),
    rows ? `Your order ${order.number}:\n${tableText(rows)}` : "",
    !pickup && parts.showOrder && kind !== "shipped" ? `Delivering to:\n${deliveryAddress(contact).join("\n")}` : "",
    pickup && kind === "received" ? `Where to collect it:\n${storeAddress(store).join("\n")}` : "",
    parts.extraText ?? "",
    orderLink ? `See your order: ${orderLink}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: parts.subject, ...renderEmail({ preheader: parts.preheader, heading: parts.heading, html, text, store }) };
}

/** Notes the email in the order's history, so staff can see what the customer was sent. */
async function noteInHistory(orderId: string, result: MailResult, subject: string) {
  if (result === "skipped") return;
  const note = result === "sent" ? `Emailed the customer: “${subject}”.` : `Couldn't email the customer “${subject}”. Please call them instead.`;
  await prisma.orderEvent.create({ data: { orderId, note } }).catch(() => undefined);
}

/** Emails the customer about their order, if they gave an email address. */
export async function emailCustomerAboutOrder(number: string, kind: OrderEmailKind) {
  try {
    const loaded = await loadOrder(number);
    if (!loaded?.email) return;
    const { store } = await readSettings();
    const mail = customerEmail(kind, loaded, store);
    const result = await sendMail({ to: loaded.email, replyTo: store.email, subject: mail.subject, html: mail.html, text: mail.text });
    await noteInHistory(loaded.order.id, result, mail.subject);
  } catch (error) {
    console.error(`[email] Order ${number} (${kind}):`, error);
  }
}

/** Tells the shop a new order request has come in. */
export async function emailShopAboutNewOrder(number: string) {
  try {
    const loaded = await loadOrder(number);
    if (!loaded) return;
    const { store } = await readSettings();
    const to = staffAlertAddresses(store.email);
    if (to.length === 0) return;

    const { order, contact } = loaded;
    const pickup = contact.method === "pickup";
    const rows = orderTable(loaded, { finalDelivery: false });
    const who = [contact.name, `Mobile: ${formatMobile(contact.phone)}`, loaded.email ? `Email: ${loaded.email}` : null].filter((line): line is string => Boolean(line));
    const where = pickup ? ["Store pickup"] : ["Delivery to:", ...deliveryAddress(contact).slice(1)];
    const link = `${siteUrl()}/admin/orders/${order.number}`;
    const html = [
      paragraph(`A new order request has come in. Please call the customer to confirm it.`),
      subheading("Customer") + lines(who),
      subheading(pickup ? "Pickup" : "Delivery") + lines(where),
      contact.note ? subheading("Their note") + paragraph(contact.note) : "",
      subheading("Order") + table(rows),
      button("Open the order", link),
    ].join("");
    const text = [
      "A new order request has come in. Please call the customer to confirm it.",
      `Customer:\n${who.join("\n")}`,
      where.join("\n"),
      contact.note ? `Their note:\n${contact.note}` : "",
      `Order:\n${tableText(rows)}`,
      `Open the order: ${link}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    const mail = renderEmail({ preheader: `${contact.name} · ${formatINR(order.totalPaise)} · ${pickup ? "pickup" : "delivery"}`, heading: `New order ${order.number}`, html, text, store });
    await sendMail({ to, replyTo: loaded.email, subject: `New order ${order.number} · ${formatINR(order.totalPaise)} · ${contact.name}`, html: mail.html, text: mail.text });
  } catch (error) {
    console.error(`[email] New order alert for ${number}:`, error);
  }
}
