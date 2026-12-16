-- AlterTable
ALTER TABLE "WhatsappAnnouncement" ADD COLUMN     "delivered" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "WhatsappOutbound" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "orderId" TEXT,
    "announcementId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'accepted',
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WhatsappOutbound_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WhatsappInbound" (
    "id" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WhatsappInbound_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WhatsappOutbound_createdAt_idx" ON "WhatsappOutbound"("createdAt");

-- CreateIndex
CREATE INDEX "WhatsappInbound_receivedAt_idx" ON "WhatsappInbound"("receivedAt");
