"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/** Marks a back-in-stock request as called (or puts it back on the list). */
export async function setCalled(id: string, called: boolean) {
  await requireStaff();
  await prisma.stockAlert.updateMany({ where: { id }, data: { notifiedAt: called ? new Date() : null } });
  revalidatePath("/admin", "layout");
}
