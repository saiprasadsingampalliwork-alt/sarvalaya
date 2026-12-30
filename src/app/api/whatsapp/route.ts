import { createHmac, timingSafeEqual } from "node:crypto";
import { after, NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { sendText } from "@/lib/whatsapp/client";
import { startWords, stopOffersWords, stopWords } from "@/lib/whatsapp/templates";

/**
 * The webhook Meta calls with customers' WhatsApp replies (set its URL to /api/whatsapp in the
 * Meta app's WhatsApp → Configuration, with WHATSAPP_VERIFY_TOKEN as the verify token).
 *
 * STOP stops every message to that number, "Stop offers" only the offers, START restarts them.
 * Anything else a customer writes is saved under Messages in the staff panel. Meta's delivery
 * reports update the order's history and the announcement's counts.
 *
 * Coexistence: the shop's number can stay active in the WhatsApp Business app on the owner's phone
 * while the API uses it too. Meta then also sends "smb_message_echoes" (what staff typed in the app)
 * and "smb_app_state_sync" (the app's contacts). An echo is added to that customer's entry under
 * Messages and marks it handled, since someone has already answered.
 *
 * Meta resends anything not answered quickly and may send a message twice, so the webhook answers
 * at once, does the work afterwards, and handles each message id only once.
 */

/** Meta checks the webhook once, when it's set up, by asking for the challenge back. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (expected && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === expected) {
    return new NextResponse(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

/** Only requests signed with the Meta app's secret are believed. */
function signedByMeta(body: string, signature: string | null) {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret || !signature?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("hex"));
  const given = Buffer.from(signature.slice("sha256=".length));
  return expected.length === given.length && timingSafeEqual(expected, given);
}

type IncomingMessage = {
  id?: string;
  from?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string; payload?: string };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
};
type StatusReport = { id?: string; status?: string; errors?: { code?: number; title?: string; message?: string; error_data?: { details?: string } }[] };
/** A message staff sent from the WhatsApp Business app (coexistence). `to` is the customer. */
type Echo = { id?: string; to?: string; type?: string; text?: { body?: string } };
type Change = {
  field?: string;
  value?: {
    contacts?: { wa_id?: string; profile?: { name?: string } }[];
    messages?: IncomingMessage[];
    statuses?: StatusReport[];
    message_echoes?: Echo[];
    state_sync?: { type?: string; action?: string }[];
  };
};
type Payload = { entry?: { changes?: Change[] }[] };

function messageText(message: IncomingMessage) {
  if (message.type === "text") return message.text?.body ?? "";
  if (message.type === "button") return message.button?.text || message.button?.payload || "";
  if (message.type === "interactive") return message.interactive?.button_reply?.title || message.interactive?.list_reply?.title || "";
  return "";
}

/** What a message without text was, for the Messages list. */
const kindOf: Record<string, string> = { image: "a photo", video: "a video", audio: "a voice message", document: "a document", sticker: "a sticker", location: "a location", contacts: "a contact" };

// TODO_CONFIRM: wording of these replies is ours, not the client's.
const replies = {
  stopped: "You won't get any more WhatsApp messages from Sarvalaya. Reply START if you change your mind.",
  offersStopped: "You won't get offers from Sarvalaya on WhatsApp any more. We'll still send updates about your orders.",
  started: "Welcome back. We'll send updates about your orders on WhatsApp again.",
};

/** The 10-digit number of an Indian sender ("919876543210"), or null for any other country. */
function indianMobile(from: string | undefined) {
  const match = /^91([6-9]\d{9})$/.exec(from ?? "");
  return match ? match[1] : null;
}

/** True the first time a message id is seen, false if it was already handled. */
async function firstTime(id: string) {
  try {
    await prisma.whatsappInbound.create({ data: { id } });
    return true;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return false;
    throw error;
  }
}

async function handle(message: IncomingMessage, phone: string, profileName: string | null) {
  const text = messageText(message).trim();
  const word = text.toLowerCase().replace(/[^a-z ]/g, "").trim();

  if (stopWords.includes(word)) {
    await prisma.whatsappContact.upsert({
      where: { phone },
      create: { phone, name: profileName, stoppedAt: new Date() },
      update: { stoppedAt: new Date(), offersOptInAt: null },
    });
    await sendText(phone, replies.stopped);
    return;
  }
  if (stopOffersWords.includes(word)) {
    await prisma.whatsappContact.updateMany({ where: { phone }, data: { offersOptInAt: null } });
    await sendText(phone, replies.offersStopped);
    return;
  }
  if (startWords.includes(word)) {
    await prisma.whatsappContact.updateMany({ where: { phone }, data: { stoppedAt: null } });
    await sendText(phone, replies.started);
    return;
  }

  // Anything else goes to Messages. Several messages in a row join one entry until staff mark
  // it handled, so a chat doesn't fill the list.
  const line = text || `[Sent ${kindOf[message.type ?? ""] ?? "a message"} on WhatsApp: open WhatsApp to see it]`;
  const open = await prisma.contactMessage.findFirst({
    where: { phone, topic: "whatsapp", handledAt: null, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    orderBy: { createdAt: "desc" },
    select: { id: true, message: true },
  });
  if (open) {
    await prisma.contactMessage.update({ where: { id: open.id }, data: { message: `${open.message}\n${line}`.slice(-4000) } });
  } else {
    // Linked to an account only when exactly one uses this number: families often share a phone,
    // and guessing would show staff the wrong person's name and email.
    const accounts = await prisma.customer.findMany({ where: { phone }, select: { id: true, name: true, email: true }, take: 2 });
    const customer = accounts.length === 1 ? accounts[0] : null;
    await prisma.contactMessage.create({
      data: { name: customer?.name ?? profileName ?? "WhatsApp customer", phone, email: customer?.email ?? null, topic: "whatsapp", message: line.slice(0, 4000), customerId: customer?.id ?? null },
    });
  }
}

/** A reply staff typed in the Business app: shown with the customer's messages, which it marks handled. */
async function handleEcho(echo: Echo, phone: string) {
  const text = echo.type === "text" ? (echo.text?.body ?? "").trim() : "";
  const line = `[Shop replied on WhatsApp] ${text || `(${kindOf[echo.type ?? ""] ?? "a message"})`}`;
  const open = await prisma.contactMessage.findFirst({
    where: { phone, topic: "whatsapp", handledAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, message: true },
  });
  // Nothing waiting for an answer, so there is nothing to update.
  if (!open) return;
  await prisma.contactMessage.update({
    where: { id: open.id },
    data: { message: `${open.message}\n${line}`.slice(-4000), handledAt: new Date(), handledBy: "WhatsApp Business app" },
  });
}

// Meta's delivery steps, in order. "failed" can follow any of them.
const steps: Record<string, number> = { accepted: 0, sent: 1, delivered: 2, read: 3 };

/** Applies one delivery report. Safe to run twice and in any order: each step is counted once. */
async function applyStatus(report: StatusReport) {
  if (!report.id || !report.status) return;
  const next = report.status;
  if (next !== "failed" && steps[next] === undefined) return;
  const row = await prisma.whatsappOutbound.findUnique({ where: { id: report.id } });
  if (!row || row.status === "failed") return;
  if (next !== "failed" && steps[next] <= (steps[row.status] ?? 0)) return;

  // Without a closing full stop, as the notes add their own.
  const reason = (report.errors?.[0]?.error_data?.details || report.errors?.[0]?.message || report.errors?.[0]?.title || "").replace(/[.\s]+$/, "") || null;
  // Only if no other report moved it since it was read above.
  const moved = await prisma.whatsappOutbound.updateMany({ where: { id: row.id, status: row.status }, data: { status: next, ...(next === "failed" ? { error: reason } : {}) } });
  if (moved.count === 0) return;

  const wasDelivered = (steps[row.status] ?? 0) >= steps.delivered;
  if (row.announcementId) {
    if (next === "failed") {
      await prisma.whatsappAnnouncement.update({ where: { id: row.announcementId }, data: { failed: { increment: 1 }, ...(wasDelivered ? { delivered: { decrement: 1 } } : {}) } });
      if (reason) await prisma.whatsappAnnouncement.updateMany({ where: { id: row.announcementId, error: null }, data: { error: reason } });
    } else if (!wasDelivered && steps[next] >= steps.delivered) {
      await prisma.whatsappAnnouncement.update({ where: { id: row.announcementId }, data: { delivered: { increment: 1 } } });
    }
  }
  if (row.orderId && next === "failed") {
    await prisma.orderEvent.create({ data: { orderId: row.orderId, note: `The WhatsApp message (${row.kind}) didn't reach the customer${reason ? `: ${reason}` : ""}. Please call them instead.` } });
  }
}

export async function POST(request: NextRequest) {
  const body = await request.text();
  if (!signedByMeta(body, request.headers.get("x-hub-signature-256"))) return new NextResponse("Forbidden", { status: 403 });

  let payload: Payload;
  try {
    payload = JSON.parse(body) as Payload;
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }

  const changes = (payload.entry ?? []).flatMap((entry) => entry.changes ?? []);
  after(async () => {
    for (const change of changes) {
      const names = new Map((change.value?.contacts ?? []).map((contact) => [contact.wa_id, contact.profile?.name ?? null]));
      for (const message of change.value?.messages ?? []) {
        try {
          const phone = indianMobile(message.from);
          if (!phone || !message.id || !(await firstTime(message.id))) continue;
          await handle(message, phone, names.get(message.from) ?? null);
        } catch (error) {
          console.error("[whatsapp] Couldn't handle a reply:", error);
        }
      }
      // Coexistence: messages staff sent from the Business app.
      for (const echo of change.value?.message_echoes ?? []) {
        try {
          const phone = indianMobile(echo.to);
          if (!phone || !echo.id || !(await firstTime(echo.id))) continue;
          await handleEcho(echo, phone);
        } catch (error) {
          console.error("[whatsapp] Couldn't handle a message sent from the Business app:", error);
        }
      }
      // The app's contact list is synced to Meta, not to us: contacts there never become offer
      // recipients, as agreeing to offers is only recorded from the shop's own forms.
      if (change.field === "smb_app_state_sync") console.info(`[whatsapp] Business app sync: ${change.value?.state_sync?.length ?? 0} change(s) ignored.`);
      for (const report of change.value?.statuses ?? []) {
        try {
          await applyStatus(report);
        } catch (error) {
          console.error("[whatsapp] Couldn't apply a delivery report:", error);
        }
      }
    }
    // Repeats come within hours, so a week of ids is plenty.
    await prisma.whatsappInbound.deleteMany({ where: { receivedAt: { lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }).catch(() => undefined);
  });
  // Answered straight away once the request is genuine, so Meta doesn't send it again.
  return NextResponse.json({ ok: true });
}
