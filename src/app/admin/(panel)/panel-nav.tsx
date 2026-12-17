"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { PanelSection } from "@/lib/admin/sections";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./icons";

export type NavCounts = Partial<Record<"orders" | "messages" | "callbacks" | "lowStock", number>>;

/** `section` decides who sees the link; "staff" is for owners only. */
type NavLink = { href: string; label: string; icon: IconName; section: PanelSection | "staff"; count?: keyof NavCounts };

const groups: { title: string | null; links: NavLink[] }[] = [
  { title: null, links: [{ href: "/admin", label: "Overview", icon: "overview", section: "overview" }] },
  {
    title: "Sales",
    links: [
      { href: "/admin/orders", label: "Orders", icon: "orders", section: "orders", count: "orders" },
      { href: "/admin/messages", label: "Messages", icon: "messages", section: "messages", count: "messages" },
      { href: "/admin/customers", label: "Customers", icon: "customers", section: "customers" },
      { href: "/admin/discounts", label: "Discount codes", icon: "discounts", section: "discounts" },
    ],
  },
  {
    title: "Catalog",
    links: [
      { href: "/admin/products", label: "Products & stock", icon: "products", section: "products", count: "lowStock" },
      { href: "/admin/categories", label: "Categories", icon: "categories", section: "categories" },
      { href: "/admin/festivals", label: "Festivals", icon: "festivals", section: "festivals" },
    ],
  },
  {
    title: "Storefront",
    links: [
      { href: "/admin/homepage", label: "Homepage", icon: "homepage", section: "homepage" },
      { href: "/admin/settings", label: "Store settings", icon: "settings", section: "settings" },
    ],
  },
  {
    title: "Marketing",
    links: [
      { href: "/admin/call-backs", label: "Call-backs", icon: "callbacks", section: "callbacks", count: "callbacks" },
      { href: "/admin/whatsapp", label: "WhatsApp", icon: "whatsapp", section: "whatsapp" },
      { href: "/admin/subscribers", label: "Subscribers", icon: "subscribers", section: "subscribers" },
    ],
  },
  { title: "Team", links: [{ href: "/admin/staff", label: "Staff", icon: "staff", section: "staff" }] },
];

function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

/** The panel's navigation: down the side on large screens, a menu that opens on phones. */
export function PanelNav({ counts, allowed, phoneFooter }: { counts: NavCounts; allowed: readonly string[]; phoneFooter?: ReactNode }) {
  return <PanelNavLinks pathname={usePathname()} counts={counts} allowed={allowed} phoneFooter={phoneFooter} />;
}

/** `allowed` lists the sections this person can use ("staff" for owners); the menu shows only those. */
/** `phoneFooter` (who is signed in, sign-out) ends the phone menu; large screens show it under the side menu instead. */
export function PanelNavLinks({ pathname, counts, allowed, phoneFooter }: { pathname: string | null; counts: NavCounts; allowed: readonly string[]; phoneFooter?: ReactNode }) {
  const [open, setOpen] = useState(false);
  // Close the phone menu after moving to another page.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }
  const shown = groups.map((group) => ({ ...group, links: group.links.filter((link) => allowed.includes(link.section)) })).filter((group) => group.links.length > 0);
  const current = shown.flatMap((group) => group.links).find((link) => isCurrent(pathname, link.href));

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="panel-nav"
        className="mx-4 mb-3 flex min-h-11 w-[calc(100%-2rem)] items-center gap-3 rounded-[4px] border border-line px-3 text-sm text-cream lg:hidden"
      >
        <Icon name={open ? "close" : "menu"} />
        <span className="flex-1 text-left font-semibold">{current?.label ?? "Menu"}</span>
        <span className="text-xs text-cream/60">{open ? "Close" : "All sections"}</span>
      </button>
      <nav id="panel-nav" aria-label="Staff panel" className={cn("px-3 pb-4 max-lg:max-h-[calc(100dvh-8.5rem)] max-lg:overflow-y-auto max-lg:overscroll-contain lg:block lg:pb-0", open ? "block" : "hidden")}>
        {shown.map((group, index) => (
          <div key={group.title ?? index} className={cn(index > 0 && "mt-5")}>
            {group.title ? <p className="mb-1.5 px-3 text-[0.65rem] font-semibold tracking-[0.2em] text-cream/50 uppercase">{group.title}</p> : null}
            <ul className="flex flex-col gap-0.5">
              {group.links.map((link) => {
                const active = isCurrent(pathname, link.href);
                const count = link.count ? counts[link.count] : undefined;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex min-h-10 items-center gap-3 rounded-[4px] px-3 text-sm transition-colors",
                        active ? "bg-gold font-semibold text-ground" : "text-cream/80 hover:bg-band hover:text-cream",
                      )}
                    >
                      <Icon name={link.icon} className={cn("size-[1.15rem]", active ? "text-ground" : "text-gold/90 group-hover:text-gold")} />
                      <span className="flex-1">{link.label}</span>
                      {count ? (
                        <span
                          className={cn(
                            "min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold",
                            active ? "bg-ground text-gold" : "bg-saffron text-on-saffron",
                          )}
                        >
                          {count}
                          <span className="sr-only"> waiting</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {phoneFooter ? <div className="mt-5 px-3 lg:hidden">{phoneFooter}</div> : null}
      </nav>
    </>
  );
}
