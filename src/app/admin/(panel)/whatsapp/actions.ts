"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { mobileSchema } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { hasStopped, recordOutbound, sendTemplate, templateLanguage, whatsappConfigured } from "@/lib/whatsapp/client";
import { declineOffers } from "@/lib/whatsapp/contacts";

export type AnnounceState = { ok: boolean; message: string } | null;

const announcementSchema = z.object({
  template: z
    .string()
    .trim()
    .min(1, "Enter the template's name.")
    .max(512)
    .regex(/^[a-z0-9_]+$/, "Template names use only small letters, numbers and _ (as in WhatsApp Manager)."),
  language: z
    .string()
    .trim()
    .regex(/^[a-z]{2,3}(_[A-Z]{2})?$/, "Use the language code the template was approved in, such as en or en_US."),
  values: z
    .string()
    .max(5000)
    .transform((text) => text.split("\n").map((line) => line.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(1000, "Each line can be at most 1,000 characters.")).max(10, "At most 10 lines.")),
  imageUrl: z.union([z.literal(""), z.string().trim().url("Check the picture's link.").startsWith("https://", "The picture's link must start with https://.")]),
});

function read(formData: FormData) {
  return announcementSchema.safeParse({
    template: formData.get("template") ?? "",
    language: formData.get("language") || templateLanguage(),
    values: formData.get("values") ?? "",
    imageUrl: formData.get("imageUrl") ?? "",
  });
}

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || "there";
/** "{name}" in a line becomes the customer's first name. */
const fill = (values: string[], name: string | null) => values.map((value) => value.replaceAll("{name}", firstName(name)));

/** Everyone who agreed to offers and hasn't replied STOP. */
const recipientsWhere = { offersOptInAt: { not: null }, stoppedAt: null };

/** Sends the announcement to one number first, to see how it looks. */
export async function sendTestAnnouncement(_previous: AnnounceState, formData: FormData): Promise<AnnounceState> {
  const staff = await requireSection("whatsapp");
  const parsed = read(formData);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the details." };
  const phone = mobileSchema.safeParse(String(formData.get("testPhone") ?? ""));
  if (!phone.success) return { ok: false, message: `Test number: ${phone.error.issues[0]?.message ?? "enter a 10-digit mobile number."}` };
  if (!whatsappConfigured()) return { ok: false, message: "WhatsApp isn't set up yet, so nothing can be sent. See “Setting up” below." };
  if (await hasStopped(phone.data)) return { ok: false, message: "That number replied STOP, so nothing is sent to it. Use another number for the test." };

  const { template, language, values, imageUrl } = parsed.data;
  const result = await sendTemplate({ to: phone.data, template, language, values: fill(values, staff.name), imageUrl: imageUrl || null });
  if (result.status === "sent") return { ok: true, message: `WhatsApp accepted the test for ${phone.data}. Check it arrived on that phone before sending to everyone.` };
  return { ok: false, message: `WhatsApp refused it: ${result.error ?? "unknown error"}` };
}

/** Sends the announcement to everyone who agreed to offers. */
export async function sendAnnouncement(_previous: AnnounceState, formData: FormData): Promise<AnnounceState> {
  const staff = await requireSection("whatsapp");
  const parsed = read(formData);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the details." };
  if (!whatsappConfigured()) return { ok: false, message: "WhatsApp isn't set up yet, so nothing can be sent. See “Setting up” below." };

  // One at a time, so a double click or two staff members can't send the same thing twice.
  const sending = await prisma.whatsappAnnouncement.findFirst({ where: { finishedAt: null, createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } }, select: { id: true } });
  if (sending) return { ok: false, message: "An announcement is still being sent. Please wait for it to finish." };

  const recipients = await prisma.whatsappContact.findMany({ where: recipientsWhere, select: { phone: true, name: true } });
  if (recipients.length === 0) return { ok: false, message: "Nobody has agreed to WhatsApp offers yet." };

  const { template, language, values, imageUrl } = parsed.data;
  const announcement = await prisma.whatsappAnnouncement.create({
    data: { template, language, bodyValues: values, imageUrl: imageUrl || null, sentBy: staff.name, recipients: recipients.length },
    select: { id: true },
  });

  after(async () => {
    let sent = 0;
    let failed = 0;
    let error: string | null = null;
    // A few at a time: quick for a few hundred customers, well within WhatsApp's limits.
    for (let start = 0; start < recipients.length; start += 5) {
      const batch = recipients.slice(start, start + 5);
      const results = await Promise.all(batch.map((person) => sendTemplate({ to: person.phone, template, language, values: fill(values, person.name), imageUrl: imageUrl || null })));
      await recordOutbound(results.map((result, index) => ({ messageId: result.messageId, phone: batch[index].phone, kind: "announcement", announcementId: announcement.id })));
      for (const result of results) {
        if (result.status === "sent") sent += 1;
        else {
          failed += 1;
          error ??= result.error ?? null;
        }
      }
      await prisma.whatsappAnnouncement.update({ where: { id: announcement.id }, data: { sent, failed, error } }).catch(() => undefined);
    }
    await prisma.whatsappAnnouncement.update({ where: { id: announcement.id }, data: { sent, failed, error, finishedAt: new Date() } }).catch(() => undefined);
  });

  revalidatePath("/admin/whatsapp");
  return { ok: true, message: `Sending to ${recipients.length} customer${recipients.length === 1 ? "" : "s"}. Refresh the page to see how it's going.` };
}

/** Stops offers for a customer who asked for that by phone or in person. */
export async function stopOffersFor(phone: string) {
  await requireSection("whatsapp");
  await declineOffers(phone);
  revalidatePath("/admin/whatsapp");
  return { ok: true, message: "Stopped." };
}
