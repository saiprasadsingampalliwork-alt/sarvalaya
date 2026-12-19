import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Wordmark } from "@/components/wordmark";
import { Container } from "@/components/ui/container";
import { addressLines, getSettings, telFromDisplay } from "@/lib/settings";
import { getMenu } from "@/lib/menu";
import { policyLinks } from "@/content/policies";

export async function Footer() {
  const [menu, { store }] = await Promise.all([getMenu(), getSettings()]);
  const shopLinks = [...menu.categories, ...(menu.festivals.length > 0 ? [{ label: "Festivals", href: "/festivals" }] : [])];

  return (
    <footer className="border-t border-line bg-ground pt-16 pb-10">
      <Container className="flex flex-wrap justify-between gap-x-16 gap-y-8">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-3">
          {/* Goes to the home page, like the logo in the header. */}
          <Link href="/" className="flex w-fit items-center gap-3 text-gold">
            <BrandMark className="size-14" />
            <Wordmark className="w-44" />
          </Link>
          <p className="max-w-sm leading-relaxed text-cream">
            {store.footerLine}
          </p>
        </div>
        <nav aria-label="Shop" className="flex min-w-0 flex-1 basis-[200px] flex-col">
          <h2 className="mb-1 text-base font-semibold text-gold">Shop</h2>
          {shopLinks.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-cream hover:text-gold">
              {link.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Help" className="flex min-w-0 flex-1 basis-[200px] flex-col">
          <h2 className="mb-1 text-base font-semibold text-gold">Help</h2>
          {policyLinks.map((link) => (
            <Link key={link.href} href={link.href} className="inline-flex min-h-11 items-center text-cream hover:text-gold">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col">
          <h2 className="mb-1 text-base font-semibold text-gold">Contact</h2>
          <Link href="/" className="inline-flex min-h-11 items-center text-cream hover:text-gold">
            Home
          </Link>
          <Link href="/about" className="inline-flex min-h-11 items-center text-cream hover:text-gold">
            About Us
          </Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center text-cream hover:text-gold">
            Contact
          </Link>
          <address className="mt-2 flex flex-col gap-1.5 text-cream not-italic">
            {store.email ? (
              <a href={`mailto:${store.email}`} className="inline-flex min-h-11 items-center hover:text-gold">
                {store.email}
              </a>
            ) : null}
            {store.phone ? (
              <a href={`tel:${telFromDisplay(store.phone)}`} className="inline-flex min-h-11 items-center hover:text-gold">
                {store.phone}
              </a>
            ) : null}
            {addressLines(store).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
        </div>
        <p className="w-full border-t border-line pt-6 text-center text-sm text-cream">
          ॥ Om Shanti Shanti Shanti ॥ &nbsp;© Sarvalaya®
        </p>
      </Container>
    </footer>
  );
}
