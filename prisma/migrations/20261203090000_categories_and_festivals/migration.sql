-- Replace the fixed ProductCategory enum with a Category tree, and add Festival tags.
-- Existing products are moved into categories that match their old enum value
-- before the enum is dropped, so no product loses its category.

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "parentId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Festival" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Festival_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_FestivalToProduct" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_FestivalToProduct_AB_pkey" PRIMARY KEY ("A","B")
);

-- Backfill: one category per old enum value.
INSERT INTO "Category" ("id", "slug", "name", "sortOrder") VALUES
    ('legacy_idol', 'god-idols', 'God Idols', 0),
    ('legacy_essential', 'pooja-essentials', 'Pooja Essentials', 1),
    ('legacy_set', 'idol-sets', 'Idol Sets', 2);

ALTER TABLE "Product" ADD COLUMN "categoryId" TEXT;

UPDATE "Product" SET "categoryId" = CASE "category"
    WHEN 'IDOL' THEN 'legacy_idol'
    WHEN 'ESSENTIAL' THEN 'legacy_essential'
    WHEN 'SET' THEN 'legacy_set'
END;

ALTER TABLE "Product" ALTER COLUMN "categoryId" SET NOT NULL;

-- DropIndex
DROP INDEX "Product_category_isActive_idx";

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "category";

-- DropEnum
DROP TYPE "ProductCategory";

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "Category_parentId_sortOrder_idx" ON "Category"("parentId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Festival_slug_key" ON "Festival"("slug");

-- CreateIndex
CREATE INDEX "Festival_sortOrder_idx" ON "Festival"("sortOrder");

-- CreateIndex
CREATE INDEX "_FestivalToProduct_B_index" ON "_FestivalToProduct"("B");

-- CreateIndex
CREATE INDEX "Product_categoryId_isActive_idx" ON "Product"("categoryId", "isActive");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FestivalToProduct" ADD CONSTRAINT "_FestivalToProduct_A_fkey" FOREIGN KEY ("A") REFERENCES "Festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_FestivalToProduct" ADD CONSTRAINT "_FestivalToProduct_B_fkey" FOREIGN KEY ("B") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
