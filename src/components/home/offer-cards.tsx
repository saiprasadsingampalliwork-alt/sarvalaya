import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { getOfferFigures, type OfferFigures } from "@/lib/catalog";
import { getShowableCoupon } from "@/lib/coupons";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";

export type OfferCard = {
  /** The big line; {price} and {off} are filled in from the shop. */
  headline: string;
  name: string;
  /** Optional strip under the card. */
  note: string;
  image: string;
  alt: string;
  href: string;
  /** CSS object-position, e.g. "50% 30%". */
  focus?: string;
};

/**
 * Fills {price} with the lowest price and {off} with the biggest saving among the card's pieces.
 * When a figure isn't there (no pieces, or nothing discounted) the line is left out rather than
 * showing a wrong or empty offer.
 */
function fillHeadline(headline: string, figures: OfferFigures) {
  let missing = false;
  const text = headline.replace(/\{(price|off)\}/g, (_, token: string) => {
    if (token === "price" && figures.pricePaise != null) return formatINR(figures.pricePaise);
    if (token === "off" && figures.offPercent > 0) return `${figures.offPercent}%`;
    missing = true;
    return "";
  });
  return missing ? null : text;
}

const rowClass =
  "-mx-6 mt-6 flex snap-x snap-mandatory scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] sm:gap-4 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden";
const itemClass = "w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-auto";

/**
 * Offers & Deals: photo cards with a big offer line and a name over the bottom of the photo, an
 * optional strip under each card, and an optional discount-code ribbon below the row. Phones and
 * tablets slide the row sideways; computers show six to a row.
 */
export async function OfferCards({ cards, code, text }: { cards: readonly OfferCard[]; code: string; text: string }) {
  const [figures, coupon] = await Promise.all([getOfferFigures(cards.map((card) => card.href)), code ? getShowableCoupon(code) : null]);
  // With a code, the ribbon shows only while that code works; without one, the text alone.
  const ribbon = code ? (coupon ? { text: text || coupon.description, code: coupon.code } : null) : text ? { text, code: null } : null;

  return (
    <>
      <ul className={rowClass}>
        {cards.map((card, index) => {
          const headline = fillHeadline(card.headline, figures[index]);
          return (
            <li key={`${card.href}-${index}`} className={itemClass}>
              <Reveal delay={(index % 6) * 70} className="h-full">
                <Link
                  href={card.href}
                  className="group/offer flex h-full flex-col overflow-hidden rounded-lg border border-gold/40 bg-band transition-[border-color,box-shadow,translate] duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_14px_30px_-16px_rgb(0_0_0/0.7)] focus-visible:border-gold"
                >
                  <span className="relative block aspect-[4/5] overflow-hidden bg-ground/40">
                    <Image
                      src={card.image}
                      alt={card.alt}
                      fill
                      style={card.focus ? { objectPosition: card.focus } : undefined}
                      className="object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover/offer:scale-105"
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 16vw"
                    />
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center px-2 pb-3 text-center text-white sm:pb-4">
                      {headline ? <span className="text-lg leading-tight font-bold tracking-[0.02em] uppercase drop-shadow sm:text-xl">{headline}</span> : null}
                      <span className={cn("leading-snug drop-shadow", headline ? "mt-0.5 text-[13px] text-white/90 sm:text-sm" : "font-serif text-xl font-bold")}>{card.name}</span>
                    </span>
                  </span>
                  {/* Every card has the strip, so the row lines up: the note, or "Shop Now". */}
                  <span className="flex min-h-11 flex-1 items-center justify-center bg-cream px-2 py-2 text-center text-[12px] leading-snug font-semibold text-ground">
                    {card.note || (
                      <>
                        Shop Now{" "}
                        <span aria-hidden="true" className="ml-1 inline-block transition-transform duration-200 motion-safe:group-hover/offer:translate-x-1">
                          →
                        </span>
                      </>
                    )}
                  </span>
                </Link>
              </Reveal>
            </li>
          );
        })}
      </ul>
      {ribbon ? (
        <Reveal className="mt-5 sm:mt-6">
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg border border-dashed border-gold/70 bg-band px-4 py-3 text-center text-cream">
            <span className="text-[15px] font-semibold">{ribbon.text}</span>
            {ribbon.code ? (
              <span className="text-[13px] text-cream/80">
                Use code{" "}
                <span className="rounded border border-gold bg-gold/15 px-2 py-0.5 font-bold tracking-[0.12em] text-gold">{ribbon.code}</span> at checkout
              </span>
            ) : null}
          </p>
        </Reveal>
      ) : null}
    </>
  );
}

export function OfferCardsSkeleton({ count }: { count: number }) {
  return (
    <ul className={rowClass} aria-hidden="true">
      {Array.from({ length: Math.max(1, Math.min(count, 6)) }, (_, index) => (
        <li key={index} className={cn(itemClass, "aspect-[4/5] animate-pulse rounded-lg bg-band")} />
      ))}
    </ul>
  );
}
