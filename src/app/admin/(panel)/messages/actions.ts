"use server";

import { revalidatePath } from "next/cache";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";

/** Marks a Contact page message as handled (or puts it back in the inbox). */
export async function setMessageHandled(id: string, handled: boolean) {
  const staff = await requireSection("messages");
  await prisma.contactMessage.updateMany({
    where: { id },
    data: handled ? { handledAt: new Date(), handledBy: staff.name } : { handledAt: null, handledBy: null },
  });
  revalidatePath("/admin", "layout");
}
