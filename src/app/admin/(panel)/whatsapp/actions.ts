"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { requireSection } from "@/lib/admin/session";
import { mobileSchema } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { fill, giveUpOnCutOff, isStalled, sendPending, stopPending } from "@/lib/whatsapp/announcements";
import { hasStopped, sendTemplate, templateLanguage, whatsappConfigured } from "@/lib/whatsapp/client";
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
  const { template, language, values, imageUrl } = parsed.data;

  // One at a time, so a double click or two staff members can't send twice. The lock makes the
  // check and the new announcement one step, so two presses at the same moment can't both pass.
  const outcome = await prisma.$transaction(async (tx): Promise<{ error: string } | { id: string; count: number }> => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('whatsapp-announcement'))`;
    const unfinished = await tx.whatsappAnnouncement.findFirst({ where: { finishedAt: null }, select: { progressAt: true, finishedAt: true } });
    if (unfinished) {
      return isStalled(unfinished)
        ? { error: "The last announcement stopped part-way. Continue or stop it under “Announcements sent” first." }
        : { error: "An announcement is still being sent. Please wait for it to finish." };
    }
    const people = await tx.whatsappContact.findMany({ where: recipientsWhere, select: { phone: true, name: true } });
    if (people.length === 0) return { error: "Nobody has agreed to WhatsApp offers yet." };
    const announcement = await tx.whatsappAnnouncement.create({
      data: { template, language, bodyValues: values, imageUrl: imageUrl || null, sentBy: staff.name, recipients: people.length },
      select: { id: true },
    });
    await tx.whatsappAnnouncementRecipient.createMany({ data: people.map((person) => ({ announcementId: announcement.id, phone: person.phone, name: person.name })) });
    return { id: announcement.id, count: people.length };
  });
  if ("error" in outcome) return { ok: false, message: outcome.error };

  const { id } = outcome;
  after(() => sendPending(id));
  revalidatePath("/admin/whatsapp");
  return { ok: true, message: `Sending to ${outcome.count} customer${outcome.count === 1 ? "" : "s"}. Refresh the page to see how it's going.` };
}

/** Carries on with an announcement that stopped part-way, sending only to customers not yet sent to. */
export async function continueAnnouncement(id: string): Promise<{ ok: boolean; message: string }> {
  await requireSection("whatsapp");
  if (!whatsappConfigured()) return { ok: false, message: "WhatsApp isn't set up, so nothing can be sent." };
  const announcement = await prisma.whatsappAnnouncement.findUnique({ where: { id }, select: { progressAt: true, finishedAt: true } });
  if (!announcement || announcement.finishedAt) return { ok: false, message: "This announcement has already finished." };
  if (!isStalled(announcement)) return { ok: false, message: "It's still sending. Refresh in a minute to see how it's going." };
  // Only one Continue gets past this, so two presses don't both start a run.
  const claimed = await prisma.whatsappAnnouncement.updateMany({ where: { id, progressAt: announcement.progressAt }, data: { progressAt: new Date() } });
  if (claimed.count === 0) return { ok: false, message: "It has just been continued. Refresh in a minute." };

  await giveUpOnCutOff(id);
  after(() => sendPending(id));
  revalidatePath("/admin/whatsapp");
  return { ok: true, message: "Carrying on. Customers already sent to won't get it again." };
}

/** Leaves out everyone not yet sent to. */
export async function stopAnnouncement(id: string): Promise<{ ok: boolean; message: string }> {
  await requireSection("whatsapp");
  const announcement = await prisma.whatsappAnnouncement.findUnique({ where: { id }, select: { progressAt: true, finishedAt: true } });
  if (!announcement || announcement.finishedAt) return { ok: false, message: "This announcement has already finished." };
  if (isStalled(announcement)) await giveUpOnCutOff(id);
  await stopPending(id);
  revalidatePath("/admin/whatsapp");
  return { ok: true, message: "Stopped. Nobody else will get it." };
}

/** Stops offers for a customer who asked for that by phone or in person. */
export async function stopOffersFor(phone: string) {
  await requireSection("whatsapp");
  await declineOffers(phone);
  revalidatePath("/admin/whatsapp");
  return { ok: true, message: "Stopped." };
}
