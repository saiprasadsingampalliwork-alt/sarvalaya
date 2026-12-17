"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { MIN_PASSWORD_LENGTH, hashPassword } from "@/lib/admin/password";
import { isPanelSection } from "@/lib/admin/sections";
import { requireOwner } from "@/lib/admin/session";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type StaffState = {
  ok: boolean;
  message: string;
  errors?: Partial<Record<"name" | "email" | "password" | "again", string>>;
  /** What was typed or ticked, so a mistake doesn't clear it (passwords are never sent back). */
  values?: { name: string; email: string; role: "OWNER" | "STAFF"; sections: string[] };
};

const password = z.string().min(MIN_PASSWORD_LENGTH, `The password needs at least ${MIN_PASSWORD_LENGTH} characters.`).max(200);

/** The role and ticked sections from a form; an owner's sections are kept empty because they can use everything. */
function access(formData: FormData) {
  const role = formData.get("role") === "OWNER" ? "OWNER" : "STAFF";
  const sections = role === "OWNER" ? [] : [...new Set(formData.getAll("sections").map(String).filter(isPanelSection))];
  return { role, sections } as const;
}

type Tx = Prisma.TransactionClient;

/**
 * Runs a change that could leave the shop without an owner. The owners' rows are locked first, so
 * two owners demoting or switching off each other at the same moment take turns, and the second
 * sees the first's change when it checks that another owner remains.
 */
function withOwnersLocked<T>(work: (tx: Tx) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "StaffUser" WHERE "role" = 'OWNER' FOR UPDATE`;
    return work(tx);
  });
}

/** Whether someone other than this person is an owner who can still sign in. */
async function anotherOwner(tx: Tx, exceptId: string) {
  return (await tx.staffUser.count({ where: { role: "OWNER", isActive: true, id: { not: exceptId } } })) > 0;
}

function refresh() {
  revalidatePath("/admin/staff");
  revalidatePath("/admin/account");
}

const newPerson = z
  .object({
    name: z.string().trim().min(1, "Enter their name.").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
    password,
    again: z.string(),
  })
  .refine((value) => value.password === value.again, { message: "The two passwords don’t match.", path: ["again"] });

/** Adds a staff member. The owner gives them the starting password, and they can change it under Account. */
export async function createStaff(_previous: StaffState | null, formData: FormData): Promise<StaffState> {
  await requireOwner();
  const parsed = newPerson.safeParse(Object.fromEntries(formData));
  const { role, sections } = access(formData);
  const values = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? ""), role, sections };
  if (!parsed.success) {
    const errors: StaffState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof NonNullable<StaffState["errors"]>;
      errors[field] ??= issue.message;
    }
    return { ok: false, message: "Please check the highlighted fields.", errors, values };
  }
  if (role === "STAFF" && sections.length === 0) return { ok: false, message: "Tick at least one section they can use.", values };

  const { name, email } = parsed.data;
  if (await prisma.staffUser.findUnique({ where: { email }, select: { id: true } })) {
    return { ok: false, message: "Someone already has a staff account with this email.", errors: { email: "Already used by another staff account." }, values };
  }
  try {
    await prisma.staffUser.create({ data: { name, email, passwordHash: await hashPassword(parsed.data.password), role, sections } });
  } catch (error) {
    // Another owner added the same email a moment ago.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, message: "Someone already has a staff account with this email.", errors: { email: "Already used by another staff account." }, values };
    }
    throw error;
  }
  refresh();
  return { ok: true, message: `Added ${name}. Give them the password yourself; they can sign in at /admin and change it under Account.` };
}

/** Changes someone's name, role and sections. Takes effect on their next click. */
export async function updateStaff(_previous: StaffState | null, formData: FormData): Promise<StaffState> {
  const owner = await requireOwner();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const { role, sections } = access(formData);
  const values = { name, email: "", role, sections };
  if (!name || name.length > 80) return { ok: false, message: "Enter their name.", errors: { name: "Enter their name." }, values };
  if (role === "STAFF" && sections.length === 0) return { ok: false, message: "Tick at least one section, or switch the account off instead.", values };

  const problem = await withOwnersLocked(async (tx) => {
    const person = await tx.staffUser.findUnique({ where: { id }, select: { role: true, isActive: true } });
    if (!person) return "This staff account no longer exists.";
    if (person.role === "OWNER" && role === "STAFF" && person.isActive && !(await anotherOwner(tx, id))) {
      return "There has to be at least one owner. Make someone else an owner first.";
    }
    await tx.staffUser.update({ where: { id }, data: { name, role, sections } });
    return null;
  });
  if (problem) return { ok: false, message: problem, values };
  refresh();
  const self = id === owner.id && role === "STAFF";
  return { ok: true, message: self ? "Saved. You're no longer an owner, so this page will close for you." : "Saved. It applies the next time they open a page." };
}

/** Switches an account off (signing them out everywhere at once) or back on. */
export async function setStaffActive(id: string, isActive: boolean): Promise<StaffState> {
  const owner = await requireOwner();
  if (!isActive && id === owner.id) return { ok: false, message: "You can't switch off your own account." };
  const result = await withOwnersLocked(async (tx): Promise<StaffState> => {
    const person = await tx.staffUser.findUnique({ where: { id }, select: { role: true, name: true } });
    if (!person) return { ok: false, message: "This staff account no longer exists." };
    if (!isActive) {
      if (person.role === "OWNER" && !(await anotherOwner(tx, id))) return { ok: false, message: "There has to be at least one owner who can sign in." };
      await tx.staffUser.update({ where: { id }, data: { isActive: false } });
      await tx.staffSession.deleteMany({ where: { staffId: id } });
      return { ok: true, message: `${person.name} is switched off and has been signed out.` };
    }
    await tx.staffUser.update({ where: { id }, data: { isActive: true, failedLogins: 0, lockedUntil: null } });
    return { ok: true, message: `${person.name} can sign in again.` };
  });
  if (result.ok) refresh();
  return result;
}

const reset = z
  .object({ id: z.string().min(1), password, again: z.string() })
  .refine((value) => value.password === value.again, { message: "The two passwords don’t match.", path: ["again"] });

/** Sets a new password for someone who forgot theirs, and signs them out everywhere. */
export async function resetStaffPassword(_previous: StaffState | null, formData: FormData): Promise<StaffState> {
  const owner = await requireOwner();
  const parsed = reset.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? "Please check the passwords.", errors: { [issue?.path[0] === "again" ? "again" : "password"]: issue?.message } };
  }
  if (parsed.data.id === owner.id) return { ok: false, message: "To change your own password, use Account." };
  const person = await prisma.staffUser.findUnique({ where: { id: parsed.data.id }, select: { name: true } });
  if (!person) return { ok: false, message: "This staff account no longer exists." };

  await prisma.$transaction([
    prisma.staffUser.update({ where: { id: parsed.data.id }, data: { passwordHash: await hashPassword(parsed.data.password), failedLogins: 0, lockedUntil: null } }),
    prisma.staffSession.deleteMany({ where: { staffId: parsed.data.id } }),
  ]);
  refresh();
  return { ok: true, message: `New password set for ${person.name}, and they've been signed out. Give them the new password yourself.` };
}
