import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { formatDate } from "@/lib/admin/orders";
import { requireSection } from "@/lib/admin/session";
import { describeCoupon } from "@/lib/coupons";
import { formatINR } from "@/lib/format-inr";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/cn";
import { Icon } from "../icons";
import { EmptyState, PageTitle, primaryButtonClass } from "../ui";
import { CouponActions } from "./coupon-ui";

export const metadata: Metadata = { title: "Discount codes" };

type SearchParams = Promise<{ saved?: string }>;

export default function DiscountsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Discount codes"
        text="Codes customers type at checkout, e.g. for a festival offer or an Instagram post. The discount shows on the order before anyone calls."
        actions={
          <Link href="/admin/discounts/new" className={primaryButtonClass}>
            <Icon name="plus" className="mr-1.5 size-4" />
            New code
          </Link>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading discount codes" />}>
        <CouponList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CouponList({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("discounts");
  const saved = (await searchParams).saved === "1";
  const [coupons, totals] = await Promise.all([
    prisma.coupon.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] }),
    prisma.order.groupBy({ by: ["couponCode"], where: { couponCode: { not: null }, status: { notIn: ["CANCELLED", "REFUNDED"] } }, _sum: { discountPaise: true, totalPaise: true } }),
  ]);
  const now = new Date();

  const status = (coupon: (typeof coupons)[number]) => {
    if (!coupon.isActive) return { label: "Off", tone: "border-line text-cream/60" };
    if (coupon.endsAt && coupon.endsAt < now) return { label: "Expired", tone: "border-line text-cream/60" };
    if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) return { label: "Used up", tone: "border-line text-cream/60" };
    if (coupon.startsAt && coupon.startsAt > now) return { label: "Scheduled", tone: "border-gold/60 text-gold" };
    return { label: "Live", tone: "border-emerald-500/50 text-emerald-300" };
  };

  return (
    <>
      {saved ? (
        <p role="status" className="border-l-2 border-gold pl-3 text-sm text-cream">
          Saved. Customers can use the code at checkout while it’s live.
        </p>
      ) : null}
      {coupons.length === 0 ? (
        <EmptyState>No discount codes yet. Create one for the next festival offer.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {coupons.map((coupon) => {
            const state = status(coupon);
            const sums = totals.find((row) => row.couponCode === coupon.code)?._sum;
            return (
              <li key={coupon.id} className="flex flex-col gap-3 rounded-[6px] border border-line bg-band/60 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/admin/discounts/${coupon.id}`} className="font-mono text-xl font-bold tracking-wider text-gold hover:underline">
                      {coupon.code}
                    </Link>
                    <p className="text-sm text-cream">{describeCoupon(coupon)}</p>
                    {coupon.description ? <p className="text-xs text-cream/60">{coupon.description}</p> : null}
                  </div>
                  <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", state.tone)}>{state.label}</span>
                </div>
                <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-sm">
                  <div>
                    <dt className="text-xs text-cream/60">Used</dt>
                    <dd className="text-cream tabular-nums">
                      {coupon.usedCount}
                      {coupon.maxUses != null ? ` of ${coupon.maxUses}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-cream/60">Given away</dt>
                    <dd className="text-cream tabular-nums">{formatINR(sums?.discountPaise ?? 0)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-cream/60">Orders worth</dt>
                    <dd className="text-cream tabular-nums">{formatINR(sums?.totalPaise ?? 0)}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-cream/60">
                    {coupon.startsAt ? `From ${formatDate(coupon.startsAt)}` : "From now"}
                    {coupon.endsAt ? ` until ${formatDate(coupon.endsAt)}` : ", no end date"}
                  </p>
                  <span className="flex items-center gap-2 max-sm:w-full">
                    <Link href={`/admin/discounts/${coupon.id}`} className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-gold px-3 text-sm whitespace-nowrap text-gold hover:bg-gold hover:text-ground max-sm:flex-auto">
                      Edit
                    </Link>
                    <CouponActions id={coupon.id} isActive={coupon.isActive} used={coupon.usedCount > 0} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
