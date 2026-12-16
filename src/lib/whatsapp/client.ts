import { localDigits } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

/**
 * Sending WhatsApp messages through Meta's WhatsApp Cloud API (set in .env; see .env.example).
 *
 * Until WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID are set, nothing is sent: each message is
 * noted in the server log instead and the shop works as before. Sending never throws, so a
 * WhatsApp problem can't stop an order or a status change.
 *
 * Messages the shop starts must use a template approved in WhatsApp Manager (see templates.ts).
 * Free text is only allowed as a reply within 24 hours of the customer writing to us.
 */

/**
 * "sent" means WhatsApp accepted the message, not that it reached the phone: delivery, or a failure
 * such as a number that isn't on WhatsApp, comes later in Meta's reports (see the webhook).
 */
export type WhatsappResult = { status: "sent" | "skipped" | "failed"; error?: string; messageId?: string };

type Config = { token: string; phoneNumberId: string; version: string };

function config(): Config | null {
  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return null;
  return { token, phoneNumberId, version: process.env.WHATSAPP_API_VERSION?.trim() || "v24.0" };
}

/** Whether WhatsApp details are set, so messages really go out. */
export function whatsappConfigured() {
  return config() !== null;
}

/** The language code the templates were approved in, e.g. "en" or "en_US". */
export function templateLanguage() {
  return process.env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "en";
}

/** WhatsApp wants the number with the country code and no "+". */
const toWhatsapp = (phone: string) => `91${localDigits(phone)}`;

/** Template values can't be empty or hold line breaks, tabs or long runs of spaces. */
const cleanValue = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 1000) || "-";

async function post(body: Record<string, unknown>, label: string): Promise<WhatsappResult> {
  const settings = config();
  if (!settings) {
    console.info(`[whatsapp] Not sent (WhatsApp isn't set up yet): ${label}`);
    return { status: "skipped" };
  }
  try {
    const response = await fetch(`https://graph.facebook.com/${settings.version}/${settings.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${settings.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
      // Don't keep anyone waiting on a slow reply.
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    if (response.ok) {
      const sent = (await response.json().catch(() => null)) as { messages?: { id?: string }[] } | null;
      return { status: "sent", messageId: sent?.messages?.[0]?.id };
    }
    const details = (await response.json().catch(() => null)) as { error?: { message?: string; error_data?: { details?: string } } } | null;
    const error = details?.error?.error_data?.details || details?.error?.message || `WhatsApp answered ${response.status}`;
    console.error(`[whatsapp] Couldn't send ${label}: ${error}`);
    return { status: "failed", error };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[whatsapp] Couldn't send ${label}: ${message}`);
    return { status: "failed", error: message };
  }
}

/** Whether this number replied STOP, in which case nothing is sent to it. */
export async function hasStopped(phone: string) {
  const contact = await prisma.whatsappContact.findUnique({ where: { phone: localDigits(phone) }, select: { stoppedAt: true } });
  return Boolean(contact?.stoppedAt);
}

export type TemplateMessage = {
  to: string;
  template: string;
  /** Values for {{1}}, {{2}}… in the template's text, in order. */
  values: string[];
  /** A picture for templates whose header is an image. */
  imageUrl?: string | null;
  language?: string;
};

/** Sends an approved template. Returns what happened rather than throwing. */
export async function sendTemplate({ to, template, values, imageUrl, language }: TemplateMessage): Promise<WhatsappResult> {
  const digits = localDigits(to);
  if (digits.length !== 10) return { status: "skipped" };
  const components = [
    ...(imageUrl ? [{ type: "header", parameters: [{ type: "image", image: { link: imageUrl } }] }] : []),
    ...(values.length ? [{ type: "body", parameters: values.map((value) => ({ type: "text", text: cleanValue(value) })) }] : []),
  ];
  return post(
    { to: toWhatsapp(digits), type: "template", template: { name: template, language: { code: language || templateLanguage() }, components } },
    `"${template}" to ${digits}`,
  );
}

/** Sends free text, which WhatsApp only allows within 24 hours of the customer's last message. */
export async function sendText(to: string, text: string): Promise<WhatsappResult> {
  const digits = localDigits(to);
  if (digits.length !== 10) return { status: "skipped" };
  return post({ to: toWhatsapp(digits), type: "text", text: { body: text.slice(0, 4000) } }, `a reply to ${digits}`);
}

/** Keeps the message's id, so Meta's delivery report can be matched to what it was for. */
export async function recordOutbound(rows: { messageId?: string; phone: string; kind: string; orderId?: string; announcementId?: string }[]) {
  const data = rows
    .filter((row): row is typeof row & { messageId: string } => Boolean(row.messageId))
    .map((row) => ({ id: row.messageId, phone: localDigits(row.phone), kind: row.kind, orderId: row.orderId ?? null, announcementId: row.announcementId ?? null }));
  if (data.length === 0) return;
  await prisma.whatsappOutbound.createMany({ data, skipDuplicates: true }).catch((error) => console.error("[whatsapp] Couldn't record sent messages:", error));
}
