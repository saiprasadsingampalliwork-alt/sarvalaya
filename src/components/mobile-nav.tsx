"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AccountMenuLink } from "@/components/account-link";
import { MobileMenuSections } from "@/components/category-menu";
import { WishlistMenuLink } from "@/components/saved/wishlist-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { NavLinks } from "@/components/nav-links";
import type { Menu } from "@/lib/menu";

export function MobileNav({ menu }: { menu: Menu }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(pathname);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const titleId = useId();

  if (pathname !== openPath) {
    setOpenPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="inline-flex size-11 items-center justify-center rounded-full border border-gold text-gold lg:hidden"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>
      {open ? (
        <nav
          id={panelId}
          aria-labelledby={titleId}
          className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-8rem)] overflow-y-auto overscroll-contain border-y border-line bg-band px-6 py-3 lg:hidden"
        >
          <h2 id={titleId} className="sr-only">
            Menu
          </h2>
          <NavLinks orientation="column" only={["/", "/shop"]} />
          <p className="mt-3 border-t border-line pt-3 text-xs font-semibold tracking-[0.12em] text-gold uppercase">Shop by category</p>
          <MobileMenuSections menu={menu} onNavigate={() => setOpen(false)} />
          <div className="mt-3 border-t border-line pt-3">
            <WishlistMenuLink onNavigate={() => setOpen(false)} />
            <AccountMenuLink onNavigate={() => setOpen(false)} />
            <NavLinks orientation="column" only={["/about", "/contact"]} />
          </div>
          {/* Phones only: the header has no room for the theme switch there. */}
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 sm:hidden">
            <span className="text-cream">Colour theme</span>
            <ThemeToggle />
          </div>
        </nav>
      ) : null}
    </>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
