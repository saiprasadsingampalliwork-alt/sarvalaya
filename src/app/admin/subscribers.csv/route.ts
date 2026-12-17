import { canUse } from "@/lib/admin/sections";
import { getStaff } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/** Every newsletter subscriber as a CSV file, for Mailchimp, Brevo or a spreadsheet. Staff with the Subscribers section only. */
export async function GET() {
  const staff = await getStaff();
  if (!staff) return new Response("Sign in to the staff panel first.", { status: 401 });
  if (!canUse(staff, "subscribers")) return new Response("You don't have access to subscribers.", { status: 403 });

  const subscribers = await prisma.newsletterSubscriber.findMany({ orderBy: { email: "asc" }, select: { email: true, confirmedAt: true } });
  // Quote every value and neutralise spreadsheet formulas (=, +, -, @).
  const cell = (value: string) => `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
  const rows = [["email", "confirmed"], ...subscribers.map((row) => [row.email, row.confirmedAt ? row.confirmedAt.toISOString().slice(0, 10) : ""])];
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const today = new Date().toISOString().slice(0, 10);

  return new Response(`﻿${csv}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sarvalaya-subscribers-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
