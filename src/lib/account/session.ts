import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Customer sign-in for the shop (email and password).
 *
 * Works like the staff sign-in: the cookie holds a random token and the database keeps only its
 * SHA-256 hash, so a copy of the database can't be used to sign in, and signing out ends the
 * session at once. Separate from the staff cookie, so a staff member shopping on the same
 * computer stays two different people.
 */
export const CUSTOMER_COOKIE = "sarvalaya_account";
const sessionDays = 30;

export type Customer = { id: string; name: string; email: string; phone: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function startCustomerSession(customerId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000);
  await prisma.customerSession.create({ data: { tokenHash: hashToken(token), customerId, expiresAt } });
  // Clear out this customer's expired sessions while we are here.
  await prisma.customerSession.deleteMany({ where: { customerId, expiresAt: { lt: new Date() } } });

  (await cookies()).set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** The signed-in customer, or null. */
export async function getCustomer(): Promise<Customer | null> {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  // Checked against the time of this request, never a prerendered one.
  await connection();

  const session = await prisma.customerSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, customer: { select: { id: true, name: true, email: true, phone: true } } },
  });
  if (!session || session.expiresAt < new Date()) return null;
  return session.customer;
}

/** The signed-in customer; anyone else is sent to sign in, then back to `next`. */
export async function requireCustomer(next = "/account"): Promise<Customer> {
  const customer = await getCustomer();
  if (!customer) redirect(`/account/sign-in?next=${encodeURIComponent(next)}`);
  return customer;
}

export async function endCustomerSession() {
  const jar = await cookies();
  const token = jar.get(CUSTOMER_COOKIE)?.value;
  if (token) await prisma.customerSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(CUSTOMER_COOKIE);
}

/** Only paths inside the shop, so a sign-in link can't be used to send someone elsewhere. */
export function safeNext(next: unknown, fallback = "/account") {
  const value = typeof next === "string" ? next : "";
  // Browsers ignore tabs and line breaks in addresses, so "/\t/site.com" would become "//site.com".
  if (/[\s\u0000-\u001f\u007f]/.test(value)) return fallback;
  return value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") && !value.startsWith("/admin") ? value : fallback;
}
