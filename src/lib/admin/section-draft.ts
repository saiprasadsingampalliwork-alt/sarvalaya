import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Unsaved changes to a home page section, kept per staff member so the live preview can draw
 * them. Only the latest draft is kept; it is cleared when the section is saved.
 */
const draftKey = (staffId: string) => `homeDraft:${staffId}`;

const draftSchema = z.object({ id: z.string(), content: z.unknown() });
export type SectionDraft = z.infer<typeof draftSchema>;

export async function writeSectionDraft(staffId: string, draft: SectionDraft) {
  const value = draft as unknown as Prisma.InputJsonObject;
  await prisma.setting.upsert({ where: { key: draftKey(staffId) }, create: { key: draftKey(staffId), value }, update: { value } });
}

export async function readSectionDraft(staffId: string, sectionId: string): Promise<SectionDraft | null> {
  const row = await prisma.setting.findUnique({ where: { key: draftKey(staffId) } });
  const parsed = draftSchema.safeParse(row?.value);
  return parsed.success && parsed.data.id === sectionId ? parsed.data : null;
}

export async function clearSectionDraft(staffId: string) {
  await prisma.setting.deleteMany({ where: { key: draftKey(staffId) } });
}
