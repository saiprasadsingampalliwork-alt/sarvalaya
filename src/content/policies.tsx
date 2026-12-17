import Link from "next/link";
import type { ReactNode } from "react";
import { legal } from "@/config/legal";
import { formatINR } from "@/lib/format-inr";
import { addressLines, type BusinessSettings, type StoreSettings } from "@/lib/settings";

/**
 * Wording for the policy pages: Shipping & delivery, Returns & refunds, Privacy and Terms.
 *
 * TODO_CONFIRM: all of this wording is new (not from the client's documents). It describes how the
 * shop works today (order requests confirmed by phone, no online payment) and must be read and
 * approved by the family, ideally with someone qualified, before launch. It is not legal advice.
 *
 * Numbers (dispatch days, damage-claim hours, return window, free-delivery amount, cash on
 * delivery) come from Store settings, so these pages always match the product pages.
 */

export const policyLinks = [
  { href: "/shipping", label: "Shipping & delivery" },
  { href: "/returns", label: "Returns & refunds" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of use" },
] as const;

type Section = { title: string; body: ReactNode[] };
type Rules = Pick<BusinessSettings, "freeShippingThresholdPaise" | "damageClaimWindowHours" | "returnWindowDays" | "codEnabled" | "dispatchDays">;

const days = (count: number) => `${count} day${count === 1 ? "" : "s"}`;

/** "on WhatsApp or by email", naming only the ways to write that are set in Store settings. */
function writeTo(store: StoreSettings) {
  const ways = [store.whatsapp ? "on WhatsApp" : null, store.email ? "by email" : null].filter(Boolean);
  return ways.length ? ways.join(" or ") : "at our store";
}

/** "call or WhatsApp us", naming only the ways to reach the shop that are set. */
function callOrMessage(store: StoreSettings) {
  const ways = [store.phone ? "call" : null, store.whatsapp ? "WhatsApp" : null, !store.phone && !store.whatsapp && store.email ? "email" : null].filter(Boolean);
  return ways.length ? `${ways.join(" or ")} us` : "visit our store";
}

/** How to reach the shop: phone, WhatsApp, email and the store address, whichever are set. */
function reachUs(store: StoreSettings): ReactNode {
  return (
    <ul>
      {store.phone ? <li>Call {store.phone}</li> : null}
      {store.whatsapp ? <li>WhatsApp {store.whatsapp}</li> : null}
      {store.email ? (
        <li>
          Email <a href={`mailto:${store.email}`}>{store.email}</a>
        </li>
      ) : null}
      <li>Visit the store: {addressLines(store).join(", ")}</li>
    </ul>
  );
}

/** The grievance officer, falling back to the store's own phone and email until a name is given. */
function grievanceOfficer(store: StoreSettings): ReactNode[] {
  const officer = legal.grievanceOfficer;
  const email = officer.email ?? store.email;
  const phone = officer.phone ?? store.phone;
  return [
    "If you have a complaint about an order or about how we handle your details, please contact our grievance officer:",
    <ul key="officer">
      {officer.name ? <li>{officer.name}, Grievance Officer, Sarvalaya</li> : <li>Grievance Officer, Sarvalaya</li>}
      {email ? (
        <li>
          Email <a href={`mailto:${email}`}>{email}</a>
        </li>
      ) : null}
      {phone ? <li>Phone {phone}</li> : null}
      <li>{addressLines(store).join(", ")}</li>
    </ul>,
    "We acknowledge every complaint within 48 hours and aim to resolve it within one month.",
  ];
}

// ---------------------------------------------------------------------------------------------

export const shippingIntro =
  "We pack every piece by hand in Visakhapatnam and send it across India, or keep it ready for you to collect from our store.";

export function shippingSections(business: Rules, store: StoreSettings): Section[] {
  const free =
    business.freeShippingThresholdPaise === 0
      ? "Delivery is free on every order."
      : `Delivery is free on orders above ${formatINR(business.freeShippingThresholdPaise)}. For smaller orders we tell you the delivery charge on the call, before anything is sent.`;
  return [
    {
      title: "How an order works",
      body: [
        "When you send an order request, nothing is charged. We call you on the number you gave to confirm the price, the delivery charge and how you would like to pay. Your order is confirmed only after that call.",
      ],
    },
    {
      title: "When it is sent",
      body: [
        business.dispatchDays
          ? `We send your order within ${days(business.dispatchDays)} of confirming it. Large idols and made-to-order pieces can take longer; we tell you on the call if so.`
          : "We tell you on the call when your order will be sent. Large idols and made-to-order pieces can take longer.",
        "After it is sent, delivery usually takes 4–6 days to metro cities and 6–8 days to other pin codes. Remote areas can take longer.",
        "We send you the courier's name and tracking number on WhatsApp, and by email if you gave one.",
      ],
    },
    { title: "Delivery charges", body: [free] },
    {
      title: "Collecting from the store",
      body: [
        `You can choose to collect your order from our store instead${store.hours ? ` (${store.hours.replace(/^Open/, "open")})` : ""}. We call you when it is ready. Please bring your order number.`,
        <span key="address">The store: {addressLines(store).join(", ")}.</span>,
      ],
    },
    {
      title: "Packing and damage in transit",
      body: [
        "Brass and copper pieces are wrapped and boxed to travel safely. If the outer box looks badly damaged when it arrives, please take a photo before opening it.",
        <>
          If a piece arrives damaged, tell us within {business.damageClaimWindowHours} hours. See <Link href="/returns">Returns &amp; refunds</Link>.
        </>,
      ],
    },
    {
      title: "If you are not home",
      body: ["The courier usually tries again or calls you. If a parcel comes back to us because it could not be delivered, we contact you to arrange sending it again; a second delivery charge may apply."],
    },
    { title: "Questions", body: ["Call or write to us about any order:", reachUs(store)] },
  ];
}

// ---------------------------------------------------------------------------------------------

export const returnsIntro = "We want every piece to reach your home as it left ours. If something isn’t right, tell us and we will put it right.";

export function returnsSections(business: Rules, store: StoreSettings): Section[] {
  return [
    {
      title: "Damaged or wrong items",
      body: [
        `If a piece arrives damaged, or you receive something different from what you ordered, tell us within ${business.damageClaimWindowHours} hours of delivery. Send a photo of the packing and of the piece ${writeTo(store)}.`,
        "We then replace it, or refund the order if a replacement isn’t available. You don’t pay to send a damaged or wrong item back.",
      ],
    },
    {
      title: "Changing your mind",
      body:
        business.returnWindowDays == null
          ? ["We don’t accept returns because you changed your mind, as idols and pooja items are sacred and personal. Please call us before ordering if you are unsure about a size or finish; we are happy to send more photos."]
          : [
              `You can return a piece within ${days(business.returnWindowDays)} of delivery if you change your mind. It must be unused, in its original packing, with any accessories.`,
              `Please ${callOrMessage(store)} first to arrange it. You pay the cost of sending it back, unless the piece was damaged or wrong.`,
              "Idols that have had a pran pratishtha or been used in pooja, and pieces made or engraved to order, can’t be returned.",
            ],
    },
    {
      title: "Handmade pieces",
      body: ["Our brass and copper pieces are cast and finished by hand. Small differences in colour, finish, weight and size from the photos are normal and part of their character; they aren’t defects."],
    },
    {
      title: "Cancelling an order",
      body: [
        `You can cancel at any time before your order is sent, free of charge: ${callOrMessage(store)} with your order number. Once it is sent, it can’t be cancelled, but the rules above for damaged or wrong items still apply.`,
        "We may cancel an order if a piece is out of stock, if we can’t reach you to confirm it, or if a price was shown wrongly. We tell you if we do, and refund anything you have paid.",
      ],
    },
    {
      title: "Refunds",
      body: [
        "Once we approve a refund, we pay it within 7 working days. We refund the way you paid, or by UPI or bank transfer for cash payments. We tell you when it has been sent.",
        "Delivery charges are refunded when the piece was damaged or wrong, or when we cancelled the order.",
      ],
    },
    { title: "How to reach us", body: [reachUs(store)] },
  ];
}

// ---------------------------------------------------------------------------------------------

export const privacyIntro = "This explains what we collect when you use the Sarvalaya website, why, and what you can ask us to do with it. We don’t sell your details to anyone.";

export function privacySections(store: StoreSettings): Section[] {
  return [
    {
      title: "What we collect",
      body: [
        <ul key="list">
          <li>
            <strong>When you order:</strong> your name, mobile number, email (if you give one), delivery address and what you ordered.
          </li>
          <li>
            <strong>If you make an account:</strong> your name, mobile, email and a password, which we store only in a scrambled form we can’t read.
          </li>
          <li>
            <strong>When you write to us or ask to be told when a piece is back:</strong> your name, contact details and message.
          </li>
          <li>
            <strong>On WhatsApp:</strong> your number, the messages you send us, and whether you agreed to offers or replied STOP.
          </li>
          <li>
            <strong>Newsletter:</strong> your email, if you sign up.
          </li>
          <li>
            <strong>Technical details:</strong> your cart, and a scrambled form of your connection’s address when a discount code is tried, deleted after about a day, to stop codes being guessed.
          </li>
        </ul>,
      ],
    },
    {
      title: "Why we use it",
      body: [
        <ul key="list">
          <li>To confirm, pack, deliver and support your order, and to call you about it.</li>
          <li>To send order updates by WhatsApp and email.</li>
          <li>To send offers and festival news, only if you agreed to them. You can stop at any time.</li>
          <li>To answer your messages, and to keep records the law requires, such as for tax.</li>
          <li>To keep the website and your account safe.</li>
        </ul>,
      ],
    },
    {
      title: "WhatsApp messages",
      body: [
        "Order updates go to the mobile number on your order. Offers go only to customers who ticked “Send me offers and festival news on WhatsApp”; that box is never ticked for you.",
        "Reply STOP to get no more WhatsApp messages from us, or START to get them again. You can also turn offers off in your account.",
      ],
    },
    {
      title: "Who we share it with",
      body: [
        "Only with the services we need to run the shop, and only what each needs:",
        <ul key="list">
          <li>Courier companies, to deliver your order.</li>
          <li>Meta (WhatsApp), to send WhatsApp messages.</li>
          <li>Our email provider, to send emails.</li>
          <li>Our website hosting, database and photo storage providers, where the website and its records are kept.</li>
        </ul>,
        "We may also share details when the law requires it.",
      ],
    },
    {
      title: "Cookies",
      body: [
        "We use only the cookies the website needs to work: one remembers your cart, one keeps you signed in, and one lets you see the order you have just placed.",
        "Your wishlist, recently viewed pieces, recent searches and theme choice are kept only in your browser, not sent to us.",
        "We don’t use advertising or tracking cookies.",
      ],
    },
    {
      title: "How long we keep it",
      body: [
        "We keep order records for as long as the law requires for accounts and tax. Account details are kept while you have an account. Messages and other details are kept only as long as they are useful, then deleted.",
      ],
    },
    {
      title: "Your choices",
      body: [
        "You can ask us to show you the details we hold about you, correct them, or delete them (except records we must keep by law). You can also withdraw your agreement to offers at any time. Contact us using the details below.",
      ],
    },
    {
      title: "Keeping it safe",
      body: ["Your details are sent over a secure connection and only the Sarvalaya team can see them in our staff panel. Passwords are stored in a form nobody can read, including us."],
    },
    { title: "Children", body: ["Our website is meant for adults. Please ask a parent or guardian to order for you if you are under 18."] },
    { title: "Changes", body: ["If we change this policy, we update it here and change the date at the top."] },
    { title: "Contact and complaints", body: grievanceOfficer(store) },
  ];
}

// ---------------------------------------------------------------------------------------------

export const termsIntro = "These terms apply when you use the Sarvalaya website or order from it. Please read them along with our other policies.";

export function termsSections(business: Rules, store: StoreSettings): Section[] {
  return [
    {
      title: "Who we are",
      body: [
        <>
          Sarvalaya is a Rathod family business in Visakhapatnam{legal.legalName ? <>, run by {legal.legalName}</> : null}.
        </>,
        <ul key="details">
          <li>Address: {addressLines(store).join(", ")}</li>
          {legal.gstin ? <li>GSTIN: {legal.gstin}</li> : null}
          {store.phone ? <li>Phone: {store.phone}</li> : null}
          {store.email ? (
            <li>
              Email: <a href={`mailto:${store.email}`}>{store.email}</a>
            </li>
          ) : null}
        </ul>,
      ],
    },
    {
      title: "Orders",
      body: [
        "Sending an order request doesn’t charge you and isn’t yet a confirmed order. We call you to confirm the price, delivery and payment; the order is confirmed when we agree them with you. We may decline an order, for example if a piece is no longer available.",
      ],
    },
    {
      title: "Prices",
      body: [
        "Prices are in Indian rupees and are the same online and in our store. We check them carefully, but if a price is shown wrongly we tell you before confirming your order, and you can choose not to go ahead.",
      ],
    },
    {
      title: "Payment",
      body: [
        business.codEnabled
          ? "You pay as agreed on the call: by UPI, in cash on delivery, or at the store when you collect."
          : "You pay as agreed on the call: by UPI, or at the store when you collect.",
      ],
    },
    {
      title: "Delivery, returns and cancellations",
      body: [
        <>
          See <Link href="/shipping">Shipping &amp; delivery</Link> and <Link href="/returns">Returns &amp; refunds</Link>.
        </>,
      ],
    },
    {
      title: "Product photos and descriptions",
      body: ["Our pieces are handmade, so each one can differ a little from its photos in colour, finish, size and weight. We describe the metal honestly; if you have any doubt, ask us before ordering."],
    },
    {
      title: "Discount codes",
      body: ["One code can be used per order. Codes can have a minimum order, an end date, a limit on uses, or be for first orders only, as shown when you apply them. We may end a code early or refuse one that is being misused."],
    },
    {
      title: "Your account",
      body: ["Please keep your password private and tell us if you think someone else has used your account. We may close an account that is misused."],
    },
    {
      title: "Using the website",
      body: ["The photos, text and design on this website belong to Sarvalaya. Please don’t copy them for commercial use without asking. Don’t try to disrupt the website or reach parts of it you aren’t meant to."],
    },
    {
      title: "Our responsibility",
      body: ["We are responsible for supplying what you ordered as described. We aren’t responsible for delays caused by couriers or events outside our control, but we will help you with them. Nothing in these terms takes away your rights under Indian consumer law."],
    },
    {
      title: "Law and disputes",
      body: [`These terms are governed by the laws of India. Please contact us first so we can try to sort out any problem; if we can’t, the courts of ${legal.jurisdiction} will decide it.`],
    },
    { title: "Grievance officer", body: grievanceOfficer(store) },
    { title: "Changes", body: ["We may update these terms. The version on this page on the day you order is the one that applies to that order."] },
  ];
}
