"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { endCustomerSession, requireCustomer, safeNext, startCustomerSession } from "@/lib/account/session";
import { CUSTOMER_MIN_PASSWORD } from "@/lib/account/rules";
import { emailWelcome } from "@/lib/email/account-emails";
import { dummyPasswordHash, hashPassword, verifyPassword } from "@/lib/admin/password";
import { mobileSchema } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { agreeToOffers, agreeToOffersQuietly, declineOffers } from "@/lib/whatsapp/contacts";

const maxFailures = 5;
const lockMinutes = 15;

type Field = "name" | "email" | "phone" | "password";
export type AccountFormState = { message: string; errors: Partial<Record<Field, string>>; values: Partial<Record<Field | "whatsappOffers", string>> };

const email = z.string().trim().toLowerCase().email("Please check the email address.").max(200);

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email,
  phone: mobileSchema,
  password: z.string().min(CUSTOMER_MIN_PASSWORD, `Use at least ${CUSTOMER_MIN_PASSWORD} characters.`).max(200, "That password is too long."),
});

/** Typed values to keep in the form after a mistake (never the password). */
const kept = (formData: FormData) => ({
  name: String(formData.get("name") ?? ""),
  email: String(formData.get("email") ?? ""),
  phone: String(formData.get("phone") ?? ""),
  whatsappOffers: String(formData.get("whatsappOffers") ?? ""),
});

export async function registerCustomer(_previous: AccountFormState | null, formData: FormData): Promise<AccountFormState> {
  const values = kept(formData);
  const parsed = registerSchema.safeParse({ ...values, password: String(formData.get("password") ?? "") });
  if (!parsed.success) {
    const errors: AccountFormState["errors"] = {};
    for (const issue of parsed.error.issues) errors[issue.path[0] as Field] ??= issue.message;
    return { message: "Please check the highlighted details.", errors, values };
  }

  const taken = { message: "Please check the highlighted details.", errors: { email: "An account with this email already exists. Sign in instead." }, values };
  if (await prisma.customer.findUnique({ where: { email: parsed.data.email }, select: { id: true } })) return taken;

  let customerId: string;
  try {
    const customer = await prisma.customer.create({
      data: { name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone, passwordHash: await hashPassword(parsed.data.password), lastLoginAt: new Date() },
      select: { id: true },
    });
    customerId = customer.id;
  } catch (error) {
    // Two sign-ups with the same email at once.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return taken;
    throw error;
  }
  if (formData.get("whatsappOffers") === "on") await agreeToOffersQuietly(parsed.data.phone, parsed.data.name, "register");
  await startCustomerSession(customerId);
  after(() => emailWelcome(customerId));
  redirect(safeNext(formData.get("next")));
}

const signInSchema = z.object({ email, password: z.string().min(1).max(200) });

export async function signInCustomer(_previous: AccountFormState | null, formData: FormData): Promise<AccountFormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = signInSchema.safeParse({ email: values.email, password: formData.get("password") });
  if (!parsed.success) return { message: "Enter your email and password.", errors: {}, values };

  const wrong = { message: "That email and password don’t match an account.", errors: {}, values };
  const customer = await prisma.customer.findUnique({ where: { email: parsed.data.email } });
  if (!customer?.passwordHash) {
    // Take as long as a real check, so the reply doesn't reveal which emails have accounts.
    await verifyPassword(parsed.data.password, await dummyPasswordHash());
    return wrong;
  }
  if (customer.lockedUntil && customer.lockedUntil > new Date()) {
    return { message: `Too many wrong passwords. Please try again in ${lockMinutes} minutes.`, errors: {}, values };
  }
  if (!(await verifyPassword(parsed.data.password, customer.passwordHash))) {
    // Counted in the database, so wrong passwords sent all at once still each count.
    const { failedLogins } = await prisma.customer.update({ where: { id: customer.id }, data: { failedLogins: { increment: 1 } }, select: { failedLogins: true } });
    if (failedLogins >= maxFailures) {
      await prisma.customer.update({ where: { id: customer.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + lockMinutes * 60_000) } });
    }
    return wrong;
  }

  await prisma.customer.update({ where: { id: customer.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await startCustomerSession(customer.id);
  redirect(safeNext(formData.get("next")));
}

export async function signOutCustomer() {
  await endCustomerSession();
  redirect("/");
}

/** Turns WhatsApp offers on or off for the signed-in customer's mobile number. */
export async function setWhatsappOffers(formData: FormData) {
  const customer = await requireCustomer();
  if (formData.get("offers") === "on") await agreeToOffers(customer.phone, customer.name, "account");
  else await declineOffers(customer.phone);
  revalidatePath("/account");
}
