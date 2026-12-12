import { siteUrl } from "@/config/site";
import { topicLabel } from "@/content/contact";
import { formatMobile } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { readSettings } from "@/lib/settings";
import { button, escapeHtml, paragraph, renderEmail, subheading } from "./layout";
import { sendMail, staffAlertAddresses } from "./mailer";

/**
 * Tells the shop a message came in from the Contact page. It is also in the staff panel under
 * Messages, so nothing is lost while email isn't set up. Never throws.
 */
export async function emailShopAboutMessage(id: string) {
  try {
    const message = await prisma.contactMessage.findUnique({ where: { id } });
    if (!message) return;
    const { store } = await readSettings();
    const to = staffAlertAddresses(store.email);
    if (to.length === 0) return;

    const topic = topicLabel(message.topic);
    const who = [message.name, `Mobile: ${formatMobile(message.phone)}`, message.email ? `Email: ${message.email}` : null, message.orderNumber ? `Order: ${message.orderNumber}` : null].filter(
      (line): line is string => Boolean(line),
    );
    const link = `${siteUrl()}/admin/messages`;
    const html = [
      paragraph(`A new message has come in from the Contact page: <strong>${escapeHtml(topic)}</strong>.`),
      subheading("From") + paragraph(who.map(escapeHtml).join("<br>")),
      subheading("Message") + paragraph(escapeHtml(message.message).replace(/\n/g, "<br>")),
      button("Open messages", link),
    ].join("");
    const text = [`A new message has come in from the Contact page: ${topic}.`, `From:\n${who.join("\n")}`, `Message:\n${message.message}`, `Open messages: ${link}`].join("\n\n");
    const mail = renderEmail({ preheader: `${message.name} · ${topic}`, heading: "New message", html, text, store });
    await sendMail({ to, replyTo: message.email, subject: `Message from ${message.name} · ${topic}`, html: mail.html, text: mail.text });
  } catch (error) {
    console.error(`[email] Contact message alert ${id}:`, error);
  }
}
