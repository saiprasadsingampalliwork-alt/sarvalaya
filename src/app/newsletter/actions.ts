"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

const emailSchema = z.string().trim().email().max(200);

export type NewsletterState = {
  ok: boolean;
  message: string;
};

export async function subscribeNewsletter(_previous: NewsletterState | null, formData: FormData): Promise<NewsletterState> {
  const parsed = emailSchema.safeParse(formData.get("email"));

  if (!parsed.success) {
    return { ok: false, message: "Please enter a valid email address." };
  }

  const email = parsed.data.toLowerCase();

  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: {},
    create: { email },
  });

  return { ok: true, message: `Thank you. Daily blessings will arrive at ${email}.` };
}
