import { Suspense } from "react";
import Link from "next/link";
import { AccountLink } from "@/components/account-link";
import { BrandMark } from "@/components/brand-mark";
import { CartBadge } from "@/components/cart-badge";
import { PrimaryNav } from "@/components/category-menu";
import { MobileNav } from "@/components/mobile-nav";
import { HeaderSearch } from "@/components/search/header-search";
import { WishlistLink } from "@/components/saved/wishlist-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Wordmark } from "@/components/wordmark";
import { Container } from "@/components/ui/container";
import { getMenu } from "@/lib/menu";
import { getSettings } from "@/lib/settings";

const tagline = "One stop shop for all your spiritual needs";
const desktopLinks = [
  { href: "/shop", label: "Shop" },
  { href: "/festivals", label: "Festivals" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

export async function Header() {
  const [menu, { announcement }] = await Promise.all([getMenu(), getSettings()]);
  const showAnnouncement = announcement.enabled && announcement.text.trim() !== "";

  return (
    <header className="relative z-30 border-b border-line bg-ground">
      {/* Announcement bar: switched on, worded and linked in the staff panel (Homepage). */}
      {showAnnouncement ? (
        <p className="bg-gold px-4 py-2.5 text-center text-sm font-medium tracking-[0.08em] text-ground">
          {announcement.href ? (
            <Link href={announcement.href} className="underline-offset-4 hover:underline">
              {announcement.text}
            </Link>
          ) : (
            announcement.text
          )}
        </p>
      ) : null}
      {/* relative: the Shop panel spans the width of this container. */}
      <Container className="relative">
        <div className="flex min-h-[4.5rem] items-stretch justify-between gap-3 sm:min-h-20 sm:gap-6">
          <Link href="/" className="flex min-w-0 items-center gap-3 py-2.5">
            <BrandMark className="size-12 sm:size-14" />
            <span className="flex min-w-0 flex-col gap-1">
              <Wordmark className="w-36 text-gold sm:w-44" />
              <span className="hidden text-xs leading-snug tracking-wide text-cream min-[400px]:block sm:tracking-[0.08em]">{tagline}</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-stretch gap-1 sm:gap-5 xl:gap-8">
            <nav aria-label="Primary" className="hidden items-stretch lg:flex">
              <Suspense fallback={<PrimaryNavFallback />}>
                <PrimaryNav menu={menu} />
              </Suspense>
            </nav>
            <div className="flex items-center gap-1 sm:gap-4">
              {/* On phones the theme switch lives in the menu, so the name has room. */}
              <span className="hidden sm:contents">
                <ThemeToggle />
              </span>
              <HeaderSearch />
              {/* On phones the wishlist and account are in the menu. */}
              <span className="hidden sm:contents">
                <WishlistLink />
                <AccountLink />
              </span>
              <CartBadge />
              <Suspense fallback={<MenuButtonFallback />}>
                <MobileNav menu={menu} />
              </Suspense>
            </div>
          </div>
        </div>
      </Container>
    </header>
  );
}

function PrimaryNavFallback() {
  return (
    <ul className="flex items-center gap-x-5 xl:gap-x-8">
      {desktopLinks.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="inline-flex min-h-11 items-center text-[15px] tracking-[0.04em] text-cream xl:tracking-[0.06em]"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function MenuButtonFallback() {
  return (
    <span
      className="inline-flex size-11 items-center justify-center rounded-full border border-gold text-gold lg:hidden"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    </span>
  );
}
