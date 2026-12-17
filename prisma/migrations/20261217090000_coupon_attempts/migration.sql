-- Discount codes tried at checkout, to slow down guessing. Rows are kept for a day.
CREATE TABLE "CouponAttempt" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CouponAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CouponAttempt_key_createdAt_idx" ON "CouponAttempt"("key", "createdAt");
CREATE INDEX "CouponAttempt_createdAt_idx" ON "CouponAttempt"("createdAt");
