import Image from "next/image";
import { focusStyle } from "@/lib/photo-guides";
import Link from "next/link";
import { AddToCartButton } from "@/components/home/add-to-cart-button";
import { WishlistButton } from "@/components/saved/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { CardRating } from "@/components/ui/card-rating";
import type { ProductCard } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { hasPriceRange } from "@/lib/variants";

/** `featured` is the large card in the Featured Idols grid: its photo grows to fill the taller card. */
export function HomeProductCard({ product, featured = false }: { product: ProductCard; featured?: boolean }) {
  const image = product.images[0];
  const meta = [product.material, product.sizeLabel].filter(Boolean).join(" · ");

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-[4px] border border-line bg-card text-ink">
      {product.badge ? <Badge className="absolute top-3.5 left-3.5 z-10">{product.badge}</Badge> : null}
      <WishlistButton slug={product.slug} name={product.name} className="absolute top-2.5 right-2.5 z-10" />
      <Link
        href={`/product/${product.slug}`}
        className={cn("relative block aspect-square", featured && "lg:aspect-auto lg:min-h-0 lg:flex-1")}
        aria-label={image?.alt ?? product.name}
      >
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            fill
            style={focusStyle(image.focus)}
            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-105"
            sizes={featured ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 480px) 100vw, (max-width: 1100px) 33vw, 300px"}
          />
        ) : (
          <span className="flex size-full items-center justify-center bg-band font-serif text-5xl text-gold">{product.name.slice(0, 1)}</span>
        )}
      </Link>
      <h3 className={cn("px-[18px] pt-4 font-serif leading-tight font-bold", featured ? "text-[1.35rem] lg:text-3xl" : "text-[1.35rem]")}>
        <Link href={`/product/${product.slug}`} className="hover:text-price">
          {product.name}
        </Link>
      </h3>
      <CardRating slug={product.slug} className="mx-[18px] mt-2" />
      <span className={cn("mx-[18px] block h-px w-9 bg-gold", featured ? "mt-3" : "mt-auto")} aria-hidden="true" />
      <div className="mt-3.5 flex items-end justify-between gap-3 px-[18px] pb-4">
        <div className="min-w-0">
          {meta ? <p className="text-xs font-semibold tracking-[0.16em] text-price uppercase">{meta}</p> : null}
          <p className="mt-2 font-serif text-2xl leading-none font-bold text-price">
            {hasPriceRange(product.variants) ? <span className="mr-1 font-sans text-sm font-normal">From</span> : null}
            {formatINR(product.pricePaise)}
          </p>
        </div>
        <AddToCartButton slug={product.slug} name={product.name} stock={product.stock} sizes={product.variants.length} />
      </div>
    </article>
  );
}
