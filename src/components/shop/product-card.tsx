import Image from "next/image";
import Link from "next/link";
import { stockLabel, stockState, type ProductCard } from "@/lib/catalog";
import { formatINR } from "@/lib/format-inr";
import { Badge } from "@/components/ui/badge";
import { CardRating } from "@/components/ui/card-rating";

export function ProductCard({ product }: { product: ProductCard }) {
  const image = product.images[0];
  const state = stockState(product.stock);
  const meta = [product.material, product.sizeLabel].filter(Boolean).join(" · ");

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-card text-ink">
      <Link href={`/product/${product.slug}`} className="block" aria-label={image?.alt ?? product.name}>
        {image ? (
          <span className="relative block aspect-square">
            <Image src={image.url} alt={image.alt} fill className="object-cover" sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 280px" />
          </span>
        ) : (
          <span className="flex aspect-square items-center justify-center bg-band font-serif text-4xl text-gold">{product.name.slice(0, 1)}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 px-4 pt-4 pb-5">
        {product.badge ? <Badge>{product.badge}</Badge> : null}
        {state === "sold-out" ? <Badge>Sold out</Badge> : null}
        <h2 className="font-serif text-[1.35rem] leading-tight font-bold">
          <Link href={`/product/${product.slug}`} className="hover:text-price">
            {product.name}
          </Link>
        </h2>
        <CardRating slug={product.slug} />
        <span className="mt-auto block h-px w-9 bg-gold" aria-hidden="true" />
        {meta ? <p className="text-xs font-semibold tracking-[0.16em] text-price uppercase">{meta}</p> : null}
        <p className="font-serif text-2xl leading-none font-bold text-price">{formatINR(product.pricePaise)}</p>
        <p className="text-sm text-ink">{stockLabel(product.stock)}</p>
      </div>
    </article>
  );
}
