-- Announcements keep one row per customer, so a send that was cut off can carry on without
-- messaging anyone twice.
ALTER TABLE "WhatsappAnnouncement" ADD COLUMN "progressAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "WhatsappAnnouncement" ADD COLUMN "skipped" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "WhatsappAnnouncementRecipient" (
    "id" TEXT NOT NULL,
    "announcementId" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "name" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "error" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WhatsappAnnouncementRecipient_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WhatsappAnnouncementRecipient_announcementId_phone_key" ON "WhatsappAnnouncementRecipient"("announcementId", "phone");
CREATE INDEX "WhatsappAnnouncementRecipient_announcementId_status_idx" ON "WhatsappAnnouncementRecipient"("announcementId", "status");

ALTER TABLE "WhatsappAnnouncementRecipient" ADD CONSTRAINT "WhatsappAnnouncementRecipient_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "WhatsappAnnouncement"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Announcements from before this change have no customer rows to carry on with.
UPDATE "WhatsappAnnouncement" SET "finishedAt" = COALESCE("finishedAt", CURRENT_TIMESTAMP);
