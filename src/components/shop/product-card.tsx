import Image from "next/image";
import { focusStyle } from "@/lib/photo-guides";
import Link from "next/link";
import { stockLabel, stockState, type ProductCard } from "@/lib/catalog";
import { formatINR } from "@/lib/format-inr";
import { hasPriceRange } from "@/lib/variants";
import { Badge } from "@/components/ui/badge";
import { CardRating } from "@/components/ui/card-rating";
import { AddToCartButton } from "@/components/home/add-to-cart-button";
import { WishlistButton } from "@/components/saved/wishlist-button";

export function ProductCard({ product }: { product: ProductCard }) {
  const image = product.images[0];
  const state = stockState(product.stock);
  const meta = [product.material, product.sizeLabel].filter(Boolean).join(" · ");

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-card text-ink">
      <WishlistButton slug={product.slug} name={product.name} className="absolute top-3 right-3 z-10" />
      <Link href={`/product/${product.slug}`} className="block" aria-label={image?.alt ?? product.name}>
        {image ? (
          <span className="relative block aspect-square">
            <Image src={image.url} alt={image.alt} fill style={focusStyle(image.focus)} className="object-cover" sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 280px" />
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
        {/* Price and stock, with a quick add to cart that skips opening the product. */}
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-2">
            <p className="font-serif text-2xl leading-none font-bold text-price">
              {hasPriceRange(product.variants) ? <span className="mr-1 font-sans text-sm font-normal">From</span> : null}
              {formatINR(product.pricePaise)}
            </p>
            <p className="text-sm text-ink">{stockLabel(product.stock)}</p>
          </div>
          <AddToCartButton slug={product.slug} name={product.name} stock={product.stock} sizes={product.variants.length} />
        </div>
      </div>
    </article>
  );
}
