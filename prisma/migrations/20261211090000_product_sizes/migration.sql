-- Product sizes: each product gets one or more variants with their own price and stock.
-- Existing products become a single size each (their current size, price, MRP and stock), and
-- existing cart lines and order lines point at that size.

-- CreateTable
CREATE TABLE "ProductVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sizeLabel" TEXT NOT NULL,
    "pricePaise" INTEGER NOT NULL,
    "mrpPaise" INTEGER,
    "stock" INTEGER NOT NULL,
    "weightGrams" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductVariant_pkey" PRIMARY KEY ("id")
);

-- One size for every existing product.
INSERT INTO "ProductVariant" ("id", "productId", "sizeLabel", "pricePaise", "mrpPaise", "stock", "sortOrder")
SELECT 'var_' || "id", "id", COALESCE(NULLIF(TRIM("sizeLabel"), ''), 'One size'), "pricePaise", "mrpPaise", "stock", 0
FROM "Product";

-- CartItem: point each line at its product's size.
DROP INDEX "CartItem_cartId_productId_key";
ALTER TABLE "CartItem" ADD COLUMN "variantId" TEXT;
UPDATE "CartItem" SET "variantId" = 'var_' || "productId";
ALTER TABLE "CartItem" ALTER COLUMN "variantId" SET NOT NULL;

-- OrderItem: remember the size ordered.
ALTER TABLE "OrderItem" ADD COLUMN "sizeSnapshot" TEXT,
ADD COLUMN "variantId" TEXT;
UPDATE "OrderItem" AS oi SET "variantId" = 'var_' || oi."productId", "sizeSnapshot" = v."sizeLabel"
FROM "ProductVariant" AS v WHERE v."id" = 'var_' || oi."productId";

-- ProductImage: a photo may belong to one size.
ALTER TABLE "ProductImage" ADD COLUMN "variantId" TEXT;

-- CreateIndex
CREATE INDEX "ProductVariant_productId_sortOrder_idx" ON "ProductVariant"("productId", "sortOrder");
CREATE UNIQUE INDEX "ProductVariant_productId_sizeLabel_key" ON "ProductVariant"("productId", "sizeLabel");
CREATE INDEX "CartItem_variantId_idx" ON "CartItem"("variantId");
CREATE UNIQUE INDEX "CartItem_cartId_variantId_key" ON "CartItem"("cartId", "variantId");

-- AddForeignKey
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ProductVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
