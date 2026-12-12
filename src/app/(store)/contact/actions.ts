"use server";

import { after } from "next/server";
import { z } from "zod";
import { contactPage, contactTopics } from "@/content/contact";
import { getCustomer } from "@/lib/account/session";
import { emailShopAboutMessage } from "@/lib/email/contact-emails";
import { mobileSchema } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

export type ContactFields = { name: string; phone: string; email: string; topic: string; orderNumber: string; message: string };
export type ContactState =
  | { ok: true; message: string }
  | { ok: false; message: string; errors: Partial<Record<keyof ContactFields, string>>; values: ContactFields };

const topics = contactTopics.map((topic) => topic.value) as [string, ...string[]];

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120, "Please shorten your name."),
  phone: mobileSchema,
  email: z.union([z.literal(""), z.string().trim().email("Please check the email address.").max(200)]),
  topic: z.enum(topics, { message: "Please choose what it’s about." }),
  orderNumber: z.string().trim().max(40, "That order number looks too long."),
  message: z.string().trim().min(10, "Please write a little more, so we can help.").max(2000, "Please keep it under 2,000 characters."),
});

/** Most messages one number can send in RECENT_MINUTES, so a stuck button or a bot can't flood the inbox. */
const RECENT_LIMIT = 3;
const RECENT_MINUTES = 10;

export async function sendContactMessage(_previous: ContactState | null, formData: FormData): Promise<ContactState> {
  const values: ContactFields = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    topic: String(formData.get("topic") ?? ""),
    orderNumber: String(formData.get("orderNumber") ?? ""),
    message: String(formData.get("message") ?? ""),
  };
  const firstName = values.name.trim().split(/\s+/)[0] || "there";

  // A field people never see; bots that fill in every field are thanked and ignored.
  if (String(formData.get("website") ?? "") !== "") return { ok: true, message: sentMessage(firstName, "0000") };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const errors: Partial<Record<keyof ContactFields, string>> = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as keyof ContactFields] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", errors, values };
  }
  const data = parsed.data;

  const since = new Date(Date.now() - RECENT_MINUTES * 60_000);
  const recent = await prisma.contactMessage.count({ where: { phone: data.phone, createdAt: { gte: since } } });
  if (recent >= RECENT_LIMIT) {
    return {
      ok: false,
      message: "We already have your recent messages and will be in touch soon. For anything urgent, please call us.",
      errors: {},
      values,
    };
  }

  const customer = await getCustomer();
  const saved = await prisma.contactMessage.create({
    data: {
      name: data.name,
      phone: data.phone,
      email: data.email ? data.email.toLowerCase() : null,
      topic: data.topic,
      orderNumber: data.topic === "order" && data.orderNumber ? data.orderNumber.toUpperCase() : null,
      message: data.message,
      customerId: customer?.id ?? null,
    },
    select: { id: true },
  });

  // After the reply: a slow or failed email never holds up the customer.
  after(() => emailShopAboutMessage(saved.id));

  return { ok: true, message: sentMessage(data.name.split(/\s+/)[0], data.phone.slice(-4)) };
}

function sentMessage(firstName: string, last4: string) {
  return contactPage.form.sent.replace("{name}", firstName).replace("{last4}", last4);
}
