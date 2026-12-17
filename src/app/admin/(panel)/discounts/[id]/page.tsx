import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { PageTitle } from "../../ui";
import { CouponForm } from "../coupon-ui";

export const metadata: Metadata = { title: "Discount code" };

type Params = Promise<{ id: string }>;

/** A Date as yyyy-mm-dd in India, for <input type="date">. */
const indianDay = (date: Date | null) => (date ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date) : "");
const rupees = (paise: number | null | undefined) => (paise == null || paise === 0 ? "" : String(paise / 100));

export default function CouponPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/discounts" className="inline-flex min-h-10 items-center self-start text-sm text-gold underline underline-offset-4">
        ← Discount codes
      </Link>
      <Suspense fallback={<LogoLoader label="Loading the discount" />}>
        <EditCoupon params={params} />
      </Suspense>
    </div>
  );
}

async function EditCoupon({ params }: { params: Params }) {
  await requireSection("discounts");
  const { id } = await params;
  const coupon = id === "new" ? null : await prisma.coupon.findUnique({ where: { id } });
  if (id !== "new" && !coupon) notFound();

  return (
    <>
      <PageTitle
        title={coupon ? coupon.code : "New discount code"}
        text={coupon && coupon.usedCount > 0 ? `Used on ${coupon.usedCount} order${coupon.usedCount === 1 ? "" : "s"}. Changes apply to new orders only.` : undefined}
      />
      <CouponForm
        isActive={coupon?.isActive ?? true}
        firstOrderOnly={coupon?.firstOrderOnly ?? false}
        initial={{
          id: coupon?.id ?? "",
          code: coupon?.code ?? "",
          description: coupon?.description ?? "",
          type: coupon?.type ?? "PERCENT",
          percent: coupon?.type === "PERCENT" ? String(coupon.value) : "",
          flat: coupon?.type === "FLAT" ? String(coupon.value / 100) : "",
          minOrder: rupees(coupon?.minOrderPaise),
          maxDiscount: rupees(coupon?.maxDiscountPaise),
          startsAt: indianDay(coupon?.startsAt ?? null),
          endsAt: indianDay(coupon?.endsAt ?? null),
          maxUses: coupon?.maxUses == null ? "" : String(coupon.maxUses),
        }}
      />
    </>
  );
}
