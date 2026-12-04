"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "@/components/motion/use-in-view";
import { cn } from "@/lib/cn";

type Item = {
  readonly name: string;
  readonly href: string;
  readonly action: string;
  readonly text: string;
  readonly image: { readonly url: string; readonly alt: string };
};
type Closing = { readonly text: string; readonly links: readonly { readonly label: string; readonly href: string }[] };

// The side photo needs a real pointer and room; touch screens get thumbnails in each row instead.
const HOVER_QUERY = "(hover: hover) and (pointer: fine) and (min-width: 64rem)";

/**
 * The ranges as an editorial index, each row a link to the shop (to the range's category
 * where it has one).
 *
 * As it scrolls into view, a fine line draws across above each row, one after another, and
 * the words settle in. On a desktop an unframed photo sits in the empty column to the left, with
 * a caption: it starts on the first range, and hovering or focusing a row glides it level with
 * that row and switches the picture (it stays on the last one when the pointer leaves). The
 * hovered row's name slides along, its line fills with the accent colour and an arrow with
 * "Shop" slides in. On touch screens each row shows a small framed photo instead.
 * The list ends with a short closing line and two buttons.
 */
export function RangeIndex({ items, closing }: { items: readonly Item[]; closing: Closing }) {
  const [listRef, inView] = useInView<HTMLDivElement>("0px 0px -15% 0px");
  const [hoverable, setHoverable] = useState(false);
  // The row being hovered or focused (for the row styles), and the row the photo shows.
  const [active, setActive] = useState<number | null>(null);
  const [shown, setShown] = useState(0);
  const photoRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<(HTMLLIElement | null)[]>([]);
  // Where the photo should be (level with its row) and where it has got to: it eases there.
  const target = useRef(0);
  const current = useRef(0);
  const frame = useRef(0);

  useEffect(() => {
    const query = window.matchMedia(HOVER_QUERY);
    const sync = () => setHoverable(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Stop the glide when the page goes away. Next keeps visited pages alive (hidden) and runs this
  // again when you come back, so the frame id must be cleared too, or placeAt() would think a
  // glide is still running and never start a new one.
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    },
    [],
  );

  const follow = useCallback(() => {
    const step = () => {
      const photo = photoRef.current;
      if (!photo) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      current.current += (target.current - current.current) * (reduce ? 1 : 0.14);
      photo.style.transform = `translate3d(0, ${current.current.toFixed(1)}px, 0)`;
      frame.current = Math.abs(target.current - current.current) < 0.5 ? 0 : requestAnimationFrame(step);
    };
    step();
  }, []);

  // Centre the photo on a row, but keep it within the list.
  const placeAt = useCallback(
    (index: number, instant = false) => {
      const row = rowsRef.current[index];
      const photo = photoRef.current;
      if (!row || !photo) return;
      const list = row.parentElement?.offsetHeight ?? 0;
      target.current = Math.max(0, Math.min(list - photo.offsetHeight, row.offsetTop + row.offsetHeight / 2 - photo.offsetHeight / 2));
      if (instant) current.current = target.current;
      if (!frame.current) frame.current = requestAnimationFrame(follow);
    },
    [follow],
  );

  // Start beside the first row, and stay level with the shown row if the window changes size.
  useEffect(() => {
    if (!hoverable) return;
    placeAt(shown, true);
    const onResize = () => placeAt(shown, true);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // Only on setup and resize; row changes glide through select() instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoverable, placeAt]);

  const select = (index: number) => {
    setActive(index);
    if (!hoverable) return;
    setShown(index);
    placeAt(index);
  };

  const showing = items[shown] ?? items[0];

  return (
    <div ref={listRef} className="range-index mt-12" data-revealed={inView ? "true" : undefined}>
      <div className="relative">
        <ul onPointerLeave={() => setActive(null)}>
          {items.map((item, index) => (
            <li
              key={item.name}
              ref={(el) => {
                rowsRef.current[index] = el;
              }}
              className="relative"
              style={{ "--i": index } as CSSProperties}
              onPointerEnter={() => select(index)}
            >
              {/* The line above the row: drawn in on scroll, then filled with the accent on hover. */}
              <span aria-hidden="true" className="range-line absolute inset-x-0 top-0 h-px bg-ink/20" />
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 top-0 h-px origin-left bg-price transition-transform duration-500 ease-out",
                  active === index ? "scale-x-100" : "scale-x-0",
                )}
              />
              <Link
                href={item.href}
                onFocus={() => select(index)}
                onBlur={() => setActive(null)}
                className="range-body grid gap-x-8 gap-y-3 py-6 outline-offset-4 sm:grid-cols-[3rem_minmax(0,1fr)] lg:grid-cols-[3rem_minmax(0,1fr)_minmax(0,20rem)_6rem] lg:items-baseline lg:py-8"
              >
                <span className="font-serif text-xl leading-none font-bold text-price/60">{String(index + 1).padStart(2, "0")}</span>
                <span className="flex items-center gap-5">
                  {/* Touch screens: a small framed photo beside the name. */}
                  <span className={cn("relative block size-16 shrink-0 rotate-[-2deg] border border-price bg-ground p-1 sm:size-20", hoverable && "hidden")}>
                    <span className="relative block size-full">
                      <Image src={item.image.url} alt="" fill className="object-cover" sizes="80px" />
                    </span>
                  </span>
                  <span
                    className={cn(
                      "font-serif text-3xl leading-tight font-bold text-ink transition-[transform,color] duration-500 ease-out sm:text-4xl lg:text-5xl",
                      active === index && "translate-x-3 text-price",
                    )}
                  >
                    {item.name}
                  </span>
                </span>
                <span className="text-base leading-relaxed text-ink/75 sm:col-start-2 lg:col-start-auto">{item.text}</span>
                {/* The link label ("Shop") with an arrow: always shown on touch screens, slides in on hover. */}
                <span
                  className={cn(
                    "flex items-center gap-2 text-sm font-semibold tracking-[0.08em] text-price uppercase transition-[opacity,translate] duration-300 ease-out sm:col-start-2 lg:col-start-auto lg:justify-end",
                    hoverable && (active === index ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"),
                  )}
                >
                  {item.action}
                  <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M3 10h13M11 5l5 5-5 5" />
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {/* The last row's closing line. */}
        <span aria-hidden="true" className="range-line block h-px bg-ink/20" style={{ "--i": items.length } as CSSProperties} />

        {hoverable && showing ? (
          // In the label column to the left of the list (the Split layout's gap is 2.5rem).
          <div ref={photoRef} aria-hidden="true" className="pointer-events-none absolute top-0 right-[calc(100%+2.5rem)] will-change-transform">
            <div className="range-body">
              {/* No frame, tilt or shadow, and the edges fade out, so the photo blends into the cream
                  page (the photos' own backgrounds are a slightly warmer cream). */}
              <div className="w-52 xl:w-60">
                <div className="relative aspect-[4/5] overflow-hidden [mask-image:radial-gradient(ellipse_at_center,#000_50%,transparent_72%)]">
                  {/* All photos are stacked and cross-fade, so switching rows is instant. */}
                  {items.map((item, index) => (
                    <Image
                      key={item.name}
                      src={item.image.url}
                      alt=""
                      fill
                      sizes="240px"
                      className={cn("object-cover transition-opacity duration-300", shown === index ? "opacity-100" : "opacity-0")}
                    />
                  ))}
                </div>
              </div>
              <p className="mt-4 flex items-baseline gap-2 text-sm text-ink/70">
                <span className="font-serif font-bold text-price">{String(shown + 1).padStart(2, "0")}</span>
                <span aria-hidden="true">—</span>
                <span className="font-semibold">{showing.name}</span>
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Closing line and buttons, so the list ends with somewhere to go. */}
      <div
        className="range-body mt-12 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"
        style={{ "--i": items.length + 1 } as CSSProperties}
      >
        <p className="max-w-xl font-serif text-2xl leading-snug text-ink sm:text-3xl">{closing.text}</p>
        <div className="flex shrink-0 flex-wrap gap-3">
          {closing.links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "inline-flex min-h-11 items-center px-6 font-semibold tracking-[0.05em] transition-colors",
                index === 0 ? "bg-price text-cream hover:bg-ink" : "border border-price text-price hover:bg-price hover:text-cream",
              )}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
