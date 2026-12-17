import { prisma } from "@/lib/prisma";
import { recordOutbound, sendTemplate } from "@/lib/whatsapp/client";

/**
 * Sending an announcement, one batch at a time, from its "pending" customer rows.
 *
 * Each batch is claimed in the database before it is sent (SKIP LOCKED, so two runs never take the
 * same customers), and each row is marked sent or failed straight after. If Vercel stops the run
 * part-way, the rows left "pending" are sent when staff press Continue. Rows caught "sending" at
 * that moment may or may not have reached the customer, so they are never sent again; they count
 * as failed with a note saying so.
 */

/** No batch for this long means the run was stopped part-way (a batch takes a second or two). */
export const STALL_MINUTES = 3;
const batchSize = 5;

export function isStalled(announcement: { finishedAt: Date | null; progressAt: Date }) {
  return !announcement.finishedAt && announcement.progressAt < new Date(Date.now() - STALL_MINUTES * 60_000);
}

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || "there";
/** "{name}" in a line becomes the customer's first name. */
export const fill = (values: string[], name: string | null) => values.map((value) => value.replaceAll("{name}", firstName(name)));

/** Marks the announcement finished once no customer is waiting or being sent to. */
async function finishIfDone(announcementId: string) {
  const left = await prisma.whatsappAnnouncementRecipient.count({ where: { announcementId, status: { in: ["pending", "sending"] } } });
  if (left === 0) await prisma.whatsappAnnouncement.updateMany({ where: { id: announcementId, finishedAt: null }, data: { finishedAt: new Date() } });
}

/**
 * Rows caught "sending" when a run was stopped: they may have gone out, so they are not sent again.
 * Only call this for a stalled announcement, when no run is still working on them.
 */
export async function giveUpOnCutOff(announcementId: string) {
  const cutOff = await prisma.whatsappAnnouncementRecipient.updateMany({
    where: { announcementId, status: "sending" },
    data: { status: "failed", error: "Sending was cut off at this point, so it may or may not have arrived." },
  });
  if (cutOff.count > 0) await prisma.whatsappAnnouncement.update({ where: { id: announcementId }, data: { failed: { increment: cutOff.count } } });
}

/** Sends to every customer still "pending". Safe to run twice at once. Never throws. */
export async function sendPending(announcementId: string) {
  try {
    const announcement = await prisma.whatsappAnnouncement.findUnique({ where: { id: announcementId }, select: { template: true, language: true, bodyValues: true, imageUrl: true, finishedAt: true } });
    if (!announcement || announcement.finishedAt) return;
    const { template, language, bodyValues, imageUrl } = announcement;

    for (;;) {
      const batch = await prisma.$queryRaw<{ id: string; phone: string; name: string | null }[]>`
        UPDATE "WhatsappAnnouncementRecipient" SET "status" = 'sending', "updatedAt" = NOW()
        WHERE "id" IN (
          SELECT "id" FROM "WhatsappAnnouncementRecipient"
          WHERE "announcementId" = ${announcementId} AND "status" = 'pending'
          ORDER BY "id" LIMIT ${batchSize}
          FOR UPDATE SKIP LOCKED
        )
        RETURNING "id", "phone", "name"`;
      if (batch.length === 0) break;

      // Anyone who replied STOP or stopped offers since the announcement was queued is left out.
      const stillAgreed = new Set(
        (await prisma.whatsappContact.findMany({ where: { phone: { in: batch.map((row) => row.phone) }, offersOptInAt: { not: null }, stoppedAt: null }, select: { phone: true } })).map((row) => row.phone),
      );
      const leftOut = batch.filter((row) => !stillAgreed.has(row.phone));
      const toSend = batch.filter((row) => stillAgreed.has(row.phone));
      if (leftOut.length > 0) {
        await prisma.whatsappAnnouncementRecipient.updateMany({ where: { id: { in: leftOut.map((row) => row.id) } }, data: { status: "skipped", error: "Stopped WhatsApp offers before it was sent." } });
      }

      const results = await Promise.all(toSend.map((row) => sendTemplate({ to: row.phone, template, language, values: fill(bodyValues, row.name), imageUrl })));
      await Promise.all(
        results.map((result, index) =>
          prisma.whatsappAnnouncementRecipient.update({
            where: { id: toSend[index].id },
            data: result.status === "sent" ? { status: "sent" } : { status: "failed", error: result.error ?? "Not sent." },
          }),
        ),
      );
      await recordOutbound(results.map((result, index) => ({ messageId: result.messageId, phone: toSend[index].phone, kind: "announcement", announcementId })));

      const sent = results.filter((result) => result.status === "sent").length;
      const firstError = results.find((result) => result.status !== "sent")?.error ?? null;
      await prisma.whatsappAnnouncement.update({
        where: { id: announcementId },
        data: { sent: { increment: sent }, failed: { increment: toSend.length - sent }, skipped: { increment: leftOut.length }, progressAt: new Date() },
      });
      if (firstError) await prisma.whatsappAnnouncement.updateMany({ where: { id: announcementId, error: null }, data: { error: firstError } });
    }
    await finishIfDone(announcementId);
  } catch (error) {
    // The rows left pending can still be sent with Continue.
    console.error("[whatsapp] Announcement stopped part-way:", error);
  }
}

/** Leaves out everyone not yet sent to. A run that is still going stops after its current batch. */
export async function stopPending(announcementId: string) {
  const left = await prisma.whatsappAnnouncementRecipient.updateMany({ where: { announcementId, status: "pending" }, data: { status: "skipped", error: "Staff stopped the announcement." } });
  if (left.count > 0) await prisma.whatsappAnnouncement.update({ where: { id: announcementId }, data: { skipped: { increment: left.count } } });
  await finishIfDone(announcementId);
}

export { finishIfDone };
