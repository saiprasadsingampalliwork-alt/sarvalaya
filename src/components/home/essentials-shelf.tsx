import Link from "next/link";
import { HomeProductCard } from "@/components/home/home-product-card";
import { LineIcon } from "@/components/line-icon";
import { Reveal } from "@/components/motion/reveal";
import { getSectionProducts } from "@/lib/home-content";
import type { ProductPick } from "@/lib/home-sections";

/** Pooja Essentials: four larger cards and a "View all" tile in the fifth place. */
export async function EssentialsShelf({ pick, href, label }: { pick: ProductPick; href: string; label: string }) {
  const products = await getSectionProducts(pick);
  if (products.length === 0) {
    return <p className="mt-11 text-center text-cream">The shop has no pieces in this collection yet.</p>;
  }

  return (
    <ul className="mt-11 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,0.75fr)] xl:gap-5">
      {products.map((product, index) => (
        <li key={product.id}>
          <Reveal delay={index * 90} variant="right" className="h-full">
            <HomeProductCard product={product} />
          </Reveal>
        </li>
      ))}
      <li className="min-[480px]:col-span-2 lg:col-span-1">
        <Reveal delay={products.length * 90} variant="right" className="h-full">
          <Link
            href={href}
            className="group/all flex h-full min-h-40 flex-col items-center justify-center gap-4 rounded-[4px] border border-dashed border-gold/70 p-6 text-center text-gold transition-colors duration-300 hover:border-solid hover:bg-gold hover:text-ground"
          >
            <span className="inline-flex size-14 items-center justify-center rounded-full border border-current">
              <LineIcon slug="pooja-essentials" className="size-7" />
            </span>
            <span className="font-serif text-2xl font-bold">{label}</span>
            <span aria-hidden="true" className="text-xl transition-transform duration-200 motion-safe:group-hover/all:translate-x-1.5">
              →
            </span>
          </Link>
        </Reveal>
      </li>
    </ul>
  );
}
