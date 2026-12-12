"use server";

import { z } from "zod";
import { MIN_PASSWORD_LENGTH, hashPassword, verifyPassword } from "@/lib/admin/password";
import { requireStaff, startSession } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

export type PasswordState = { ok: boolean; message: string };

const schema = z
  .object({
    current: z.string().min(1, "Enter your current password."),
    next: z.string().min(MIN_PASSWORD_LENGTH, `The new password needs at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
    again: z.string(),
  })
  .refine((value) => value.next === value.again, { message: "The two new passwords don’t match." });

/** Changes the signed-in person's password and signs out every other browser. */
export async function changePassword(_previous: PasswordState | null, formData: FormData): Promise<PasswordState> {
  const staff = await requireStaff();
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the passwords." };

  const user = await prisma.staffUser.findUnique({ where: { id: staff.id }, select: { passwordHash: true } });
  if (!user || !(await verifyPassword(parsed.data.current, user.passwordHash))) return { ok: false, message: "Your current password isn’t right." };

  await prisma.$transaction([
    prisma.staffUser.update({ where: { id: staff.id }, data: { passwordHash: await hashPassword(parsed.data.next) } }),
    prisma.staffSession.deleteMany({ where: { staffId: staff.id } }),
  ]);
  // Keep this browser signed in with a fresh session.
  await startSession(staff.id);
  return { ok: true, message: "Password changed. Any other phone or computer signed in as you has been signed out." };
}
