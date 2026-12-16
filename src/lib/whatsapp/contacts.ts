import { localDigits } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

/** Where a customer agreed to WhatsApp offers. */
export type OptInSource = "checkout" | "register" | "account";

/**
 * Records that this number agreed to offers and festival news on WhatsApp. It never undoes a STOP:
 * the number typed into a form isn't verified, so only a START sent from that phone itself can.
 */
export async function agreeToOffers(phone: string, name: string | null, source: OptInSource) {
  const digits = localDigits(phone);
  const now = new Date();
  await prisma.whatsappContact.upsert({
    where: { phone: digits },
    create: { phone: digits, name, offersOptInAt: now, optInSource: source },
    update: { ...(name ? { name } : {}), offersOptInAt: now, optInSource: source },
  });
}

/** Stops offers for this number (order updates still go out). */
export async function declineOffers(phone: string) {
  await prisma.whatsappContact.updateMany({ where: { phone: localDigits(phone) }, data: { offersOptInAt: null } });
}

/** Whether this number agreed to offers, and whether it replied STOP (which stops everything). */
export async function whatsappChoice(phone: string) {
  const contact = await prisma.whatsappContact.findUnique({ where: { phone: localDigits(phone) }, select: { offersOptInAt: true, stoppedAt: true } });
  return { offers: Boolean(contact?.offersOptInAt), stopped: Boolean(contact?.stoppedAt) };
}

/**
 * agreeToOffers for use after an order or account has been saved: a failure is only logged, so
 * the customer isn't shown an error (and tempted to order again) for something that worked.
 */
export async function agreeToOffersQuietly(phone: string, name: string | null, source: OptInSource) {
  try {
    await agreeToOffers(phone, name, source);
  } catch (error) {
    console.error(`[whatsapp] Couldn't save the offers choice for ${localDigits(phone)} (${source}):`, error);
  }
}
