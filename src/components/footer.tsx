import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { Wordmark } from "@/components/wordmark";
import { Container } from "@/components/ui/container";
import { store, storeAddressLines } from "@/config/store";
import { getMenu } from "@/lib/menu";

export async function Footer() {
  const menu = await getMenu();
  const shopLinks = [...menu.categories, ...(menu.festivals.length > 0 ? [{ label: "Festivals", href: "/festivals" }] : [])];

  return (
    <footer className="border-t border-line bg-ground pt-16 pb-10">
      <Container className="flex flex-wrap justify-between gap-x-16 gap-y-8">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-3">
          <p className="flex items-center gap-3 text-gold">
            <BrandMark className="size-14" />
            <Wordmark className="w-44" />
          </p>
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
            <a href={`mailto:${store.email}`} className="inline-flex min-h-11 items-center hover:text-gold">
              {store.email}
            </a>
            <a href={`tel:${store.phone.tel}`} className="inline-flex min-h-11 items-center hover:text-gold">
              {store.phone.display}
            </a>
            {storeAddressLines().map((line) => (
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
