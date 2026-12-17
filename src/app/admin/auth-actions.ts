"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dummyPasswordHash, verifyPassword } from "@/lib/admin/password";
import { endSession, startSession } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

const maxFailures = 5;
const lockMinutes = 15;

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export type SignInState = { message: string; email: string };

export async function signIn(_previous: SignInState | null, formData: FormData): Promise<SignInState> {
  const parsed = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { message: "Enter your email and password.", email };

  const wrong = { message: "That email and password don’t match a staff account.", email };
  const staff = await prisma.staffUser.findUnique({ where: { email: parsed.data.email } });

  if (!staff || !staff.isActive) {
    // Take as long as a real check, so the reply doesn't reveal which emails have accounts.
    await verifyPassword(parsed.data.password, await dummyPasswordHash());
    return wrong;
  }

  if (staff.lockedUntil && staff.lockedUntil > new Date()) {
    return { message: `Too many wrong passwords. Try again after ${lockMinutes} minutes, or ask the owner to reset it.`, email };
  }

  if (!(await verifyPassword(parsed.data.password, staff.passwordHash))) {
    const failures = staff.failedLogins + 1;
    await prisma.staffUser.update({
      where: { id: staff.id },
      data: failures >= maxFailures ? { failedLogins: 0, lockedUntil: new Date(Date.now() + lockMinutes * 60_000) } : { failedLogins: failures },
    });
    return wrong;
  }

  await prisma.staffUser.update({ where: { id: staff.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await startSession(staff.id);
  // Drop the browser's copy of panel pages, so nothing seen by the previous person on this computer stays.
  revalidatePath("/admin", "layout");

  const next = String(formData.get("next") ?? "");
  // Only paths inside the panel, so the sign-in link can't be used to send someone elsewhere.
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

/** Ends the session. The button then loads the sign-in page afresh (see SignOutButton). */
export async function signOut() {
  await endSession();
  revalidatePath("/admin", "layout");
}
