"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useEffect, useOptimistic, useRef, useState, type CSSProperties } from "react";
import { LineIcon } from "@/components/line-icon";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { aboutPromises } from "@/content/about";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { removeLine, setLineQuantity } from "./actions";

export type CartLine = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  /** Material and size, e.g. "Brass · 6 inch". */
  readonly meta: string;
  readonly pricePaise: number;
  readonly stock: number;
  readonly quantity: number;
  readonly image: { readonly url: string; readonly alt: string } | null;
};

// How long a removed row takes to fold away (matches the row's transition below).
const LEAVE_MS = 380;

// The promises shown under the summary, in the client's words from the About page.
const reassurance = aboutPromises.items.filter((item) => ["material", "tag", "whatsapp"].includes(item.icon));

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The cart with something in it: the items on the left, and on the right an order summary that
 * stays in view while you scroll. Quantity and remove update the screen at once and save in the
 * background; a removed row folds away and the totals count to their new value. On phones the
 * summary sits below the items, and a slim bar with the total and the button stays at the foot
 * of the screen until the summary itself comes into view.
 */
export function CartView({ lines, freeShippingPaise, city }: { lines: readonly CartLine[]; freeShippingPaise: number; city: string }) {
  const [shownLines, apply] = useOptimistic(lines, (state, change: { id: string; quantity: number | null }) =>
    change.quantity === null ? state.filter((line) => line.id !== change.id) : state.map((line) => (line.id === change.id ? { ...line, quantity: change.quantity! } : line)),
  );
  const { showToast } = useToast();
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  // Lines with a change on its way to the server. Their buttons wait until it is saved, so quick
  // taps can't send changes that overtake each other.
  const [busyLines, setBusyLines] = useState<ReadonlySet<string>>(new Set());
  const busyRef = useRef(new Set<string>());
  const lock = (id: string) => {
    if (busyRef.current.has(id)) return false;
    busyRef.current.add(id);
    setBusyLines(new Set(busyRef.current));
    return true;
  };
  const unlock = (id: string) => {
    busyRef.current.delete(id);
    setBusyLines(new Set(busyRef.current));
  };
  const summaryRef = useRef<HTMLElement>(null);
  const [summaryVisible, setSummaryVisible] = useState(false);

  useEffect(() => {
    const summary = summaryRef.current;
    if (!summary) return;
    // The bar is only needed while the summary is still below the screen, not once you have
    // scrolled past it to the footer.
    const observer = new IntersectionObserver(([entry]) => setSummaryVisible(entry.isIntersecting || entry.boundingClientRect.top < 0), { threshold: 0.2 });
    observer.observe(summary);
    return () => observer.disconnect();
  }, []);

  const changeQuantity = (line: CartLine, quantity: number) => {
    const next = Math.max(1, Math.min(quantity, line.stock, 99));
    if (next === line.quantity || !lock(line.id)) return;
    startTransition(async () => {
      apply({ id: line.id, quantity: next });
      try {
        await setLineQuantity(line.id, next);
      } catch {
        // The quantity on screen goes back to what was saved when this ends.
        showToast(`Couldn’t update ${line.name}. Please check your connection and try again.`); // TODO_CONFIRM wording
      } finally {
        unlock(line.id);
      }
    });
  };

  const remove = (line: CartLine) => {
    if (leaving.has(line.id) || !lock(line.id)) return;
    setLeaving((set) => new Set(set).add(line.id));
    window.setTimeout(
      () =>
        startTransition(async () => {
          apply({ id: line.id, quantity: null });
          try {
            await removeLine(line.id);
          } catch {
            setLeaving((set) => {
              const next = new Set(set);
              next.delete(line.id);
              return next;
            });
            showToast(`Couldn’t remove ${line.name}. Please check your connection and try again.`); // TODO_CONFIRM wording
          } finally {
            unlock(line.id);
          }
        }),
      reduceMotion() ? 0 : LEAVE_MS,
    );
  };

  const counted = shownLines.filter((line) => !leaving.has(line.id));
  const subtotal = counted.reduce((sum, line) => sum + line.pricePaise * line.quantity, 0);
  const itemCount = counted.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div className="mt-8 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] xl:gap-20">
      <div>
        <ul className="border-t border-line">
          {shownLines.map((line, index) => (
            <li
              key={line.id}
              className={cn(
                "cart-enter grid transition-[grid-template-rows,opacity] ease-out",
                leaving.has(line.id) ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
              )}
              style={{ "--i": index, transitionDuration: `${LEAVE_MS}ms` } as CSSProperties}
            >
              <div className="min-h-0 overflow-hidden">
                <Row line={line} busy={busyLines.has(line.id)} onQuantity={(quantity) => changeQuantity(line, quantity)} onRemove={() => remove(line)} />
              </div>
            </li>
          ))}
        </ul>

        {/* Phones: the total and the button stay at the foot of the screen until the summary shows.
            Fixed rather than sticky, so it takes no room in the page when it slides away. */}
        <div
          className={cn(
            "fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-ground/95 px-6 py-3 backdrop-blur transition-[opacity,translate] duration-300 lg:hidden",
            summaryVisible && "pointer-events-none translate-y-full opacity-0",
          )}
          aria-hidden={summaryVisible || undefined}
          data-bottom-bar
        >
          <div>
            <p className="text-xs tracking-[0.12em] text-cream/70 uppercase">Total</p>
            <Amount paise={subtotal} className="font-serif text-2xl font-bold text-gold" />
          </div>
          <Button href="/checkout" tabIndex={summaryVisible ? -1 : undefined}>
            Place order request
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-8">
        <Summary ref={summaryRef} subtotal={subtotal} itemCount={itemCount} freeShippingPaise={freeShippingPaise} city={city} />
        <ul className="cart-enter flex flex-col gap-3 px-1" style={{ "--i": shownLines.length + 1 } as CSSProperties}>
          {reassurance.map((item) => (
            <li key={item.title} className="flex items-center gap-3 text-sm text-cream/80">
              <LineIcon slug={item.icon} className="size-5 shrink-0 text-gold" />
              {item.title}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Row({ line, busy, onQuantity, onRemove }: { line: CartLine; busy: boolean; onQuantity: (quantity: number) => void; onRemove: () => void }) {
  const qtyId = `qty-${line.id}`;

  return (
    <div className="flex gap-5 border-b border-line py-6 sm:gap-8 sm:py-8">
      <Link href={`/product/${line.slug}`} className="relative block size-24 shrink-0 overflow-hidden rounded-[2px] bg-card sm:size-36" tabIndex={-1} aria-hidden="true">
        {line.image ? (
          <Image src={line.image.url} alt="" fill sizes="(max-width: 640px) 96px, 144px" className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:hover:scale-105" />
        ) : (
          <span className="flex size-full items-center justify-center bg-band font-serif text-4xl text-gold">{line.name.slice(0, 1)}</span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Link href={`/product/${line.slug}`} className="font-serif text-2xl leading-tight font-bold text-cream hover:text-gold sm:text-3xl">
              {line.name}
            </Link>
            {line.meta ? <p className="mt-1 text-sm text-cream/65">{line.meta}</p> : null}
            <p className="mt-1 text-sm text-cream/80">{formatINR(line.pricePaise)} each</p>
          </div>
          <Amount paise={line.pricePaise * line.quantity} className="shrink-0 font-serif text-2xl text-gold sm:text-3xl" />
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 pt-4">
          <div className="flex items-center gap-3">
            <span id={qtyId} className="sr-only">
              Quantity of {line.name}
            </span>
            <div className="inline-flex items-center border border-line" role="group" aria-labelledby={qtyId} aria-busy={busy || undefined}>
              <button
                type="button"
                className="inline-flex size-11 items-center justify-center text-lg text-gold disabled:opacity-40"
                aria-label={`Decrease quantity of ${line.name}`}
                disabled={busy || line.quantity <= 1}
                onClick={() => onQuantity(line.quantity - 1)}
              >
                −
              </button>
              <span className="relative inline-flex min-w-12 items-center justify-center text-cream tabular-nums">
                <span aria-live="polite">{line.quantity}</span>
                {busy ? <span className="busy-ring absolute right-0.5 size-2.5 border-[1.5px] text-gold" role="status" aria-label="Saving" /> : null}
              </span>
              <button
                type="button"
                className="inline-flex size-11 items-center justify-center text-lg text-gold disabled:opacity-40"
                aria-label={`Increase quantity of ${line.name}`}
                disabled={busy || line.quantity >= Math.min(line.stock, 99)}
                onClick={() => onQuantity(line.quantity + 1)}
              >
                +
              </button>
            </div>
            {line.quantity >= line.stock ? <span className="text-xs text-cream/60">Only {line.stock} in stock</span> : null}
          </div>
          <button type="button" onClick={onRemove} disabled={busy} className="min-h-11 text-sm disabled:opacity-50 text-cream/70 underline decoration-cream/30 underline-offset-4 hover:text-gold hover:decoration-gold">
            Remove<span className="sr-only"> {line.name}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ ref, subtotal, itemCount, freeShippingPaise, city }: { ref: React.Ref<HTMLElement>; subtotal: number; itemCount: number; freeShippingPaise: number; city: string }) {
  const free = subtotal >= freeShippingPaise;
  const toFree = freeShippingPaise - subtotal;

  return (
    <section
      ref={ref}
      aria-labelledby="summary-title"
      className="cart-enter summary-panel rounded-[4px] bg-card p-7 text-ink shadow-[0_20px_50px_-30px_rgb(0_0_0/0.6)] sm:p-9"
      style={{ "--i": 1 } as CSSProperties}
    >
      <h2 id="summary-title" className="font-serif text-3xl font-bold">
        Order summary
      </h2>
      <dl className="mt-6 flex flex-col gap-3 text-base">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink/75">
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
          </dt>
          <dd>
            <Amount paise={subtotal} />
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-ink/75">Delivery</dt>
          <dd className={cn(free && "font-semibold text-price")}>{free ? "Free" : "Confirmed on call"}</dd>
        </div>
      </dl>
      {!free && toFree > 0 ? (
        <p className="mt-3 text-sm text-ink/65">Add {formatINR(toFree)} more for free delivery.</p>
      ) : null}
      <p className="mt-2 flex items-center gap-2 text-sm text-ink/65">
        <LineIcon slug="location" className="size-4 shrink-0 text-price" />
        Or pick it up free from our store in {city}.
      </p>
      <div className="mt-6 flex items-baseline justify-between gap-4 border-t border-ink/15 pt-6">
        <span className="text-sm font-semibold tracking-[0.12em] uppercase">Total</span>
        <Amount paise={subtotal} className="font-serif text-4xl font-bold text-price" />
      </div>
      <Button href="/checkout" className="mt-7 w-full">
        Place order request
      </Button>
      <p className="mt-4 text-sm leading-relaxed text-ink/70">No payment now. We call you to confirm the price, delivery and payment.</p>
    </section>
  );
}

/** A rupee amount that counts to its new value when it changes (instantly with reduced motion). */
function Amount({ paise, className }: { paise: number; className?: string }) {
  const [shown, setShown] = useState(paise);
  const from = useRef(paise);

  useEffect(() => {
    const start = from.current;
    if (start === paise) return;
    const duration = reduceMotion() ? 0 : 500;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = duration ? Math.min(1, (now - began) / duration) : 1;
      const eased = 1 - Math.pow(1 - t, 3);
      // Whole rupees on the way, the exact amount at the end.
      const value = t < 1 ? Math.round((start + (paise - start) * eased) / 100) * 100 : paise;
      from.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paise]);

  return <span className={cn("tabular-nums", className)}>{formatINR(shown)}</span>;
}
