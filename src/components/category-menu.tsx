"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { LineIcon } from "@/components/line-icon";
import { CtaLink, HeadingText, IconBadge, MenuItemLink } from "@/components/ui/menu-link";
import { isActivePath } from "@/config/nav";
import type { Menu, MenuLink } from "@/lib/menu";
import { cn } from "@/lib/cn";

const linkClass = "inline-flex min-h-11 items-center text-[15px] tracking-[0.04em] xl:tracking-[0.06em]";

/**
 * Desktop navigation in one row: Shop (a full-width panel of every category and its
 * subcategories), Festivals (a list), About and Contact. Panels open on hover, or with the
 * arrow button for keyboard and touch users. Choosing a link closes the panel at once, even
 * while the pointer is still over it.
 */
export function PrimaryNav({ menu }: { menu: Menu }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<"shop" | "festivals" | null>(null);
  // A panel just used to pick a link stays shut until the pointer leaves it, so hovering
  // doesn't hold it open over the page that was chosen.
  const [dismissed, setDismissed] = useState<"shop" | "festivals" | null>(null);
  const [openPath, setOpenPath] = useState(pathname);
  const rootRef = useRef<HTMLUListElement>(null);
  const shopPanelId = useId();
  const festivalPanelId = useId();

  if (pathname !== openPath) {
    setOpenPath(pathname);
    setOpen(null);
  }

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${open}"]`)?.focus();
      setOpen(null);
    }

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function closeOnLink(name: "shop" | "festivals") {
    return (event: MouseEvent<HTMLDivElement>) => {
      if (!(event.target as Element).closest("a")) return;
      setOpen(null);
      setDismissed(name);
    };
  }

  function leave(name: "shop" | "festivals") {
    if (open === name) setOpen(null);
    if (dismissed === name) setDismissed(null);
  }

  const shopActive = isActivePath(pathname, "/shop") || isActivePath(pathname, "/product");

  return (
    <ul ref={rootRef} className="flex h-full items-stretch gap-x-5 xl:gap-x-8">
      <li className="group flex items-center" onMouseLeave={() => leave("shop")}>
        <Link href="/shop" aria-current={shopActive ? "page" : undefined} className={cn(linkClass, shopActive ? "text-gold" : "text-cream hover:text-gold")}>
          Shop
        </Link>
        <ToggleButton
          name="shop"
          label="Shop categories"
          open={open === "shop"}
          panelId={shopPanelId}
          onToggle={(value) => {
            setDismissed(null);
            setOpen(value);
          }}
        />
        <Panel id={shopPanelId} open={open === "shop"} dismissed={dismissed === "shop"} onClick={closeOnLink("shop")} className="inset-x-0">
          <div className="grid gap-x-10 gap-y-6 px-8 py-7" style={{ gridTemplateColumns: `repeat(${Math.max(menu.categories.length, 1)}, minmax(0, 1fr))` }}>
            {menu.categories.map((category) => (
              <div key={category.href}>
                <Link href={category.href} className="group/heading inline-flex min-h-11 items-center gap-3 font-serif text-2xl font-bold text-gold">
                  <IconBadge slug={category.slug} />
                  <HeadingText>{category.label}</HeadingText>
                </Link>
                <div className="pl-11">
                  <MenuList items={category.items} />
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-line px-8 py-3">
            <CtaLink href="/shop">Browse the whole shop</CtaLink>
          </div>
        </Panel>
      </li>
      {menu.festivals.length > 0 ? (
        <li className="group relative flex items-center" onMouseLeave={() => leave("festivals")}>
          <NavLink href="/festivals" pathname={pathname}>
            Festivals
          </NavLink>
          <ToggleButton
            name="festivals"
            label="Festival list"
            open={open === "festivals"}
            panelId={festivalPanelId}
            onToggle={(value) => {
              setDismissed(null);
              setOpen(value);
            }}
          />
          <Panel id={festivalPanelId} open={open === "festivals"} dismissed={dismissed === "festivals"} onClick={closeOnLink("festivals")} className="right-0 w-[30rem]">
            <div className="px-6 py-4">
              <MenuList items={menu.festivals} columns />
            </div>
            <div className="border-t border-line px-6 py-2">
              <CtaLink href="/festivals">All festivals</CtaLink>
            </div>
          </Panel>
        </li>
      ) : null}
      <li className="flex items-center">
        <NavLink href="/about" pathname={pathname}>
          About Us
        </NavLink>
      </li>
      <li className="flex items-center">
        <NavLink href="/contact" pathname={pathname}>
          Contact
        </NavLink>
      </li>
    </ul>
  );
}

function NavLink({ href, pathname, children }: { href: string; pathname: string; children: ReactNode }) {
  const active = isActivePath(pathname, href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={cn(linkClass, active ? "text-gold" : "text-cream hover:text-gold")}>
      {children}
    </Link>
  );
}

function ToggleButton({
  name,
  label,
  open,
  panelId,
  onToggle,
}: {
  name: "shop" | "festivals";
  label: string;
  open: boolean;
  panelId: string;
  onToggle: (value: "shop" | "festivals" | null) => void;
}) {
  return (
    <button
      type="button"
      data-menu={name}
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => onToggle(open ? null : name)}
      className="inline-flex min-h-11 min-w-8 items-center justify-center text-gold"
    >
      <span className="sr-only">{label}</span>
      <Chevron className={cn(open && "rotate-180")} />
    </button>
  );
}

function Panel({
  id,
  open,
  dismissed,
  onClick,
  className,
  children,
}: {
  id: string;
  open: boolean;
  dismissed: boolean;
  onClick: (event: MouseEvent<HTMLDivElement>) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    // The click only closes the panel after a link inside it is chosen; the links do the navigating.
    <div
      id={id}
      onClick={onClick}
      className={cn("absolute top-full z-40 border border-line bg-ground/75 shadow-xl backdrop-blur-md", open ? "block" : dismissed ? "hidden" : "hidden group-hover:block", className)}
    >
      {children}
    </div>
  );
}

function MenuList({ items, columns = false }: { items: MenuLink[]; columns?: boolean }) {
  return (
    <ul className={cn(columns && "grid grid-cols-2 gap-x-6")}>
      {items.map((item) => (
        <li key={item.href}>
          <MenuItemLink href={item.href}>{item.label}</MenuItemLink>
        </li>
      ))}
    </ul>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4 transition-transform", className)} aria-hidden="true">
      <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Mobile version: each category and the festival list is a native disclosure. */
export function MobileMenuSections({ menu, onNavigate }: { menu: Menu; onNavigate?: () => void }) {
  const sections = [
    ...menu.categories.map((category) => ({ ...category, viewAll: `All ${category.label}` })),
    ...(menu.festivals.length > 0
      ? [{ slug: "festivals", label: "Festivals", href: "/festivals", items: menu.festivals, viewAll: "All festivals" }]
      : []),
  ];

  return (
    <ul className="flex flex-col">
      {sections.map((section) => (
        <li key={section.href}>
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-[15px] tracking-[0.04em] text-cream [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-3">
                <LineIcon slug={section.slug} className="size-4 text-gold" />
                {section.label}
              </span>
              <Chevron className="text-gold group-open:rotate-180" />
            </summary>
            <ul className="mb-2 ml-2 border-l border-line pl-5">
              <li>
                <Link href={section.href} onClick={onNavigate} className="flex min-h-11 items-center text-[15px] font-semibold text-gold">
                  {section.viewAll}
                </Link>
              </li>
              {section.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={onNavigate} className="flex min-h-11 items-center text-[15px] text-cream hover:text-gold">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </li>
      ))}
    </ul>
  );
}
