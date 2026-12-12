import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Staff sign-in for the panel at /admin.
 *
 * The cookie holds a random token; the database keeps only its SHA-256 hash, so a copy of the
 * database can't be used to sign in, and signing out (or deactivating someone) ends the session
 * at once. Every admin page and every admin action calls requireStaff(): the layout alone is not
 * a security check, because server actions can be called directly.
 */
export const STAFF_COOKIE = "sarvalaya_staff";
const sessionDays = 7;

export type Staff = { id: string; name: string; email: string };

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function startSession(staffId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + sessionDays * 24 * 60 * 60 * 1000);
  await prisma.staffSession.create({ data: { tokenHash: hashToken(token), staffId, expiresAt } });
  // Clear out this person's expired sessions while we are here.
  await prisma.staffSession.deleteMany({ where: { staffId, expiresAt: { lt: new Date() } } });

  (await cookies()).set(STAFF_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** The signed-in staff member, or null. */
export async function getStaff(): Promise<Staff | null> {
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return null;
  // Checked against the time of this request, never a prerendered one.
  await connection();

  const session = await prisma.staffSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, staff: { select: { id: true, name: true, email: true, isActive: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.staff.isActive) return null;

  const { id, name, email } = session.staff;
  return { id, name, email };
}

/** The signed-in staff member; anyone else is sent to the sign-in page. */
export async function requireStaff(): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/admin/sign-in");
  return staff;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (token) await prisma.staffSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(STAFF_COOKIE);
}
