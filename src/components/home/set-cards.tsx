import Image from "next/image";
import { focusStyle } from "@/lib/photo-guides";
import Link from "next/link";
import { AddToCartButton } from "@/components/home/add-to-cart-button";
import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/format-inr";
import { getSectionProducts } from "@/lib/home-content";
import type { ProductPick } from "@/lib/home-sections";
import { hasPriceRange } from "@/lib/variants";

/**
 * Complete Mandir Sets as wide cards, two per row: photo on one side, details on the other.
 * TODO_CONFIRM: a "what's inside" list needs a contents field on the product; until then the
 * card shows the description and the piece's facts.
 */
export async function SetCards({ pick }: { pick: ProductPick }) {
  const products = await getSectionProducts(pick);
  if (products.length === 0) {
    return <p className="mt-11 text-center text-cream">The shop has no sets yet.</p>;
  }

  return (
    <ul className="mt-11 grid gap-5 md:grid-cols-2 xl:gap-6">
      {products.map((product, index) => {
        const image = product.images[0];
        const facts = [
          product.deity ? { label: "Deity", value: product.deity } : null,
          product.material ? { label: "Material", value: product.material } : null,
          product.sizeLabel ? { label: "Size", value: product.sizeLabel } : null,
        ].filter((fact) => fact !== null);

        return (
          <li key={product.id}>
            <Reveal delay={(index % 2) * 120} variant="flip" className="h-full">
              <article className="group/set grid h-full overflow-hidden rounded-[4px] border border-line bg-card text-ink sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
                <Link href={`/product/${product.slug}`} className="relative block aspect-square sm:aspect-auto sm:min-h-72" aria-label={image?.alt ?? product.name}>
                  {image ? (
                    <Image
                      src={image.url}
                      alt={image.alt}
                      fill
                      style={focusStyle(image.focus)}
                      className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/set:scale-105"
                      sizes="(max-width: 768px) 100vw, 25vw"
                    />
                  ) : null}
                  {product.badge ? <Badge className="absolute top-3.5 left-3.5">{product.badge}</Badge> : null}
                </Link>
                <div className="flex flex-col gap-3 p-6">
                  <h3 className="font-serif text-2xl leading-tight font-bold sm:text-3xl">
                    <Link href={`/product/${product.slug}`} className="hover:text-price">
                      {product.name}
                    </Link>
                  </h3>
                  <span className="block h-px w-9 bg-gold" aria-hidden="true" />
                  <p className="text-base leading-relaxed text-ink/80">{product.description}</p>
                  {facts.length > 0 ? (
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                      {facts.map((fact) => (
                        <div key={fact.label}>
                          <dt className="text-xs font-semibold tracking-[0.16em] text-price uppercase">{fact.label}</dt>
                          <dd className="text-ink">{fact.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                    <p className="font-serif text-3xl leading-none font-bold text-price">
                      {hasPriceRange(product.variants) ? <span className="mr-1 font-sans text-sm font-normal">From</span> : null}
                      {formatINR(product.pricePaise)}
                    </p>
                    <AddToCartButton slug={product.slug} name={product.name} stock={product.stock} sizes={product.variants.length} />
                  </div>
                </div>
              </article>
            </Reveal>
          </li>
        );
      })}
    </ul>
  );
}
