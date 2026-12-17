import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { ThemeToggle } from "@/components/theme-toggle";
import { allowedSections, canUse } from "@/lib/admin/sections";
import { requireStaff } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { readSettings } from "@/lib/settings";
import { Icon } from "./icons";
import { PanelNav, PanelNavLinks } from "./panel-nav";
import { SignOutButton } from "./sign-out-button";

/**
 * The staff panel's frame: navigation (with counts of what is waiting) and who is signed in.
 * The sign-in check here only decides what to show (the menu lists only the sections this person
 * can use); each page and action checks again with requireSection() or requireOwner().
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-panel flex flex-1 flex-col lg:flex-row">
      <aside className="sticky top-0 z-30 flex flex-col border-b border-line bg-ground lg:h-dvh lg:w-64 lg:shrink-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6 lg:pt-6 lg:pb-7">
          <Link href="/admin" className="flex items-center gap-2.5">
            <BrandMark className="size-10" />
            <span className="leading-tight">
              <span className="block font-serif text-xl font-bold text-cream">Sarvalaya</span>
              <span className="block text-[0.62rem] tracking-[0.24em] text-gold uppercase">Staff panel</span>
            </span>
          </Link>
          <div className="lg:hidden">
            <ThemeToggle area="staff" />
          </div>
        </div>
        <Suspense fallback={<PanelNavLinks pathname={null} counts={{}} allowed={[]} />}>
          <NavWithCounts />
        </Suspense>
        <div className="mt-auto hidden px-6 pt-8 pb-6 lg:block">
          <Suspense fallback={null}>
            <SignedIn />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</div>
      </div>
    </div>
  );
}

/** Orders to call, unhandled messages, call-backs ready and low stock, shown as badges in the navigation. */
async function NavWithCounts() {
  const staff = await requireStaff();
  const allowed: string[] = allowedSections(staff).map((section) => section.key);
  if (staff.role === "OWNER") allowed.push("staff");
  const { business } = await readSettings();
  // Only counted for sections this person can open.
  const [orders, messages, callbacks, lowStock] = await Promise.all([
    canUse(staff, "orders") ? prisma.order.count({ where: { status: { in: ["COD_PENDING", "PAID"] } } }) : undefined,
    canUse(staff, "messages") ? prisma.contactMessage.count({ where: { handledAt: null } }) : undefined,
    canUse(staff, "callbacks") ? prisma.stockAlert.count({ where: { notifiedAt: null, product: { isActive: true, stock: { gt: 0 } } } }) : undefined,
    canUse(staff, "products") ? prisma.product.count({ where: { isActive: true, variants: { some: { stock: { lte: business.lowStockThreshold } } } } }) : undefined,
  ]);
  return <PanelNav counts={{ orders, messages, callbacks, lowStock }} allowed={allowed} phoneFooter={<SignedIn withTheme={false} />} />;
}

/** Who is signed in, with links to their account, the shop and sign-out. `withTheme`: phones have the theme switch in the top bar already. */
async function SignedIn({ withTheme = true }: { withTheme?: boolean }) {
  const staff = await requireStaff();
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-5">
      {withTheme ? (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-cream/60">Theme</span>
          <ThemeToggle area="staff" />
        </div>
      ) : null}
      <Link href="/admin/account" className="flex items-center gap-3 rounded-[4px] hover:text-gold">
        <span className="flex size-9 items-center justify-center rounded-full bg-gold font-semibold text-ground">{staff.name.slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0 text-sm leading-tight">
          <span className="block truncate font-semibold text-cream">{staff.name}</span>
          <span className="block truncate text-xs text-cream/60">{staff.email}</span>
        </span>
      </Link>
      <div className="flex items-center justify-between text-xs">
        <Link href="/" target="_blank" className="flex min-h-10 items-center gap-1.5 text-cream/70 hover:text-gold">
          <Icon name="external" className="size-4" />
          View the shop
        </Link>
        <SignOutButton className="min-h-10 text-gold underline underline-offset-4" />
      </div>
    </div>
  );
}
