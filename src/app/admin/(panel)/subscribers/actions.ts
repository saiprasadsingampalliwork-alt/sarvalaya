"use server";

import { revalidatePath } from "next/cache";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/** Removes someone who asked to stop getting the newsletter. */
export async function removeSubscriber(id: string) {
  await requireSection("subscribers");
  await prisma.newsletterSubscriber.deleteMany({ where: { id } });
  revalidatePath("/admin/subscribers");
  return { ok: true, message: "Removed." };
}
