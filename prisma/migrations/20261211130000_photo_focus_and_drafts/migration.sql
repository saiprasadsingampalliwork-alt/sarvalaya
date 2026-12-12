-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "imageFocus" TEXT;

-- AlterTable
ALTER TABLE "Festival" ADD COLUMN     "imageFocus" TEXT;

-- AlterTable
ALTER TABLE "HeroSlide" ADD COLUMN     "imageFocus" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "isDraft" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ProductImage" ADD COLUMN     "focus" TEXT;

