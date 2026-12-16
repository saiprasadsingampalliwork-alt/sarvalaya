-- CreateTable
CREATE TABLE "WhatsappContact" (
    "phone" TEXT NOT NULL,
    "name" TEXT,
    "offersOptInAt" TIMESTAMP(3),
    "optInSource" TEXT,
    "stoppedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhatsappContact_pkey" PRIMARY KEY ("phone")
);

-- CreateTable
CREATE TABLE "WhatsappAnnouncement" (
    "id" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "bodyValues" TEXT[],
    "imageUrl" TEXT,
    "sentBy" TEXT NOT NULL,
    "recipients" INTEGER NOT NULL DEFAULT 0,
    "sent" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "WhatsappAnnouncement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WhatsappContact_offersOptInAt_idx" ON "WhatsappContact"("offersOptInAt");

-- CreateIndex
CREATE INDEX "WhatsappAnnouncement_createdAt_idx" ON "WhatsappAnnouncement"("createdAt");
