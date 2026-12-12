-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'FLAT');

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "couponCode" TEXT,
ADD COLUMN     "discountPaise" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "featuredOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "isFeatured" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "HeroSlide" (
    "id" TEXT NOT NULL,
    "eyebrow" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "accent" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "imageAlt" TEXT NOT NULL,
    "primaryLabel" TEXT NOT NULL,
    "primaryHref" TEXT NOT NULL,
    "secondaryLabel" TEXT,
    "secondaryHref" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HeroSlide_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "type" "DiscountType" NOT NULL,
    "value" INTEGER NOT NULL,
    "minOrderPaise" INTEGER NOT NULL DEFAULT 0,
    "maxDiscountPaise" INTEGER,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Coupon_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HeroSlide_isActive_sortOrder_idx" ON "HeroSlide"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Coupon_code_key" ON "Coupon"("code");

-- Start the hero editor with the slides the shop showed before (from src/content/home.ts).
INSERT INTO "HeroSlide" ("id", "eyebrow", "title", "accent", "text", "imageUrl", "imageAlt", "primaryLabel", "primaryHref", "secondaryLabel", "secondaryHref", "sortOrder") VALUES
('hero_ganesha', '॥ SHREE GANESHAYA NAMAH ॥', 'Bring the Divine', 'Home', 'Sarvalaya brings you brass, copper and bronze pieces for every Telugu home: pooja sets, diyas, cookware, serveware, pelli sare items and thoughtful gifts. Part of the Rathod family business serving Vizag since 1977, trusted by 50,000+ customers, we offer real metal, clearly described, at the same price online and in our store.', '/assets/hero-banner.jpg', 'Polished brass Ganesha on a carved wooden stand beside a lit diya', 'Explore Idols', '/shop?category=god-idols', 'Pooja Essentials', '/shop?category=pooja-essentials', 0),
('hero_shiva', 'DIVINE PRESENCE', 'Lord', 'Shiva', 'Each murti is shaped, detailed and finished by hand, then blessed with care before it reaches you.', '/assets/hero-banner-2.png', 'Brass idol of a seated Lord Shiva with his trishul on a carved wooden stand, beside a lit diya and a brass pot of leaves', 'Shop Shiva', '/shop?deity=Shiva', 'All idols', '/shop?category=god-idols', 1),
('hero_venkateswara', 'FOR THE HOME MANDIR', 'Lord', 'Venkateswara', 'Brass pooja sets, thalis, diyas and deities for the home mandir.', '/assets/hero-banner-3.png', 'Brass idol of Lord Venkateswara in an arched frame on a carved wooden stand, with a lit diya, a bowl of red flowers and a bell', 'Shop Venkateswara', '/shop?deity=Venkateswara', 'Pooja Essentials', '/shop?category=pooja-essentials', 2);
