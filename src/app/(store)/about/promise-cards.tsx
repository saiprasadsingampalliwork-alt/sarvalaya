"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/cn";

type Promise_ = { readonly icon: string; readonly title: string; readonly text: string };

// The pinned, scroll-driven version needs room and motion; everywhere else it is a swipe carousel.
const PINNED_QUERY = "(min-width: 64rem) and (min-height: 46rem) and (prefers-reduced-motion: no-preference)";
// Share of each step's scroll during which the current card holds still before the next one moves.
const HOLD = 0.4;
const EDGE = "max(1.5rem, calc((100vw - 1600px) / 2 + 1.5rem))";

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The promises as a row of cards.
 *
 * On large screens the row pins to the screen while the page scrolls: the current card sits in
 * the middle, holds for a moment, then the next glides in from the right. Cards waiting on the
 * right sit lower, smaller and fainter; ones that have passed fade back. A counter and a line
 * above show how far along you are. On phones, small windows and with reduced motion it is a
 * carousel that snaps card to card by swiping. The cards are plain HTML either way.
 * `heading` (the label and title) is placed inside the pinned screen, above the cards.
 */
export function PromiseCards({ items, heading }: { items: readonly Promise_[]; heading: ReactNode }) {
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(PINNED_QUERY);
    const sync = () => setPinned(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // The heading sits inside the pinned screen, so the label and title stay above the cards.
  return pinned ? <Pinned items={items} heading={heading} /> : <Swipe items={items} heading={heading} />;
}

function Pinned({ items, heading }: { items: readonly Promise_[]; heading: ReactNode }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const stops = useRef<number[]>([]);
  const scrollLength = useRef(0);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return;
    const cards = () => Array.from(track.children) as HTMLElement[];
    let shown = -1;

    const measure = () => {
      const list = cards();
      const first = list[0];
      const last = list[list.length - 1];
      if (!first || !last) return;
      // Enough padding at each end for the first and last cards to sit in the middle.
      track.style.paddingLeft = `${(window.innerWidth - first.offsetWidth) / 2}px`;
      track.style.paddingRight = `${(window.innerWidth - last.offsetWidth) / 2}px`;
      stops.current = list.map((el) => el.offsetLeft + el.offsetWidth / 2 - window.innerWidth / 2);
      scrollLength.current = (list.length - 1) * Math.max(480, window.innerHeight * 0.7);
      outer.style.height = `${scrollLength.current + window.innerHeight}px`;
    };

    const update = () => {
      const points = stops.current;
      if (points.length < 2) return;
      const raw = clamp(-outer.getBoundingClientRect().top / scrollLength.current) * (points.length - 1);
      const step = Math.min(points.length - 2, Math.floor(raw));
      // Hold still for the first part of each step, then glide to the next card.
      const eased = easeInOut(clamp((raw - step - HOLD) / (1 - HOLD)));
      const x = points[step] + (points[step + 1] - points[step]) * eased;
      track.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
      const position = step + eased;
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${(position / (points.length - 1)).toFixed(4)})`;

      const half = window.innerWidth / 2;
      cards().forEach((el) => {
        const offset = (el.offsetLeft + el.offsetWidth / 2 - x - half) / half; // 0 in the middle
        const far = clamp(Math.abs(offset) - 0.06);
        const card = el.firstElementChild as HTMLElement | null;
        if (!card) return;
        card.style.transform = `translate3d(0, ${(far * (offset > 0 ? 48 : 18)).toFixed(1)}px, 0) scale(${(1 - far * 0.12).toFixed(3)})`;
        card.style.opacity = (1 - far * 0.6).toFixed(3);
      });

      const next = Math.round(position);
      if (next !== shown) {
        shown = next;
        setCurrent(next);
      }
    };

    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const resize = () => {
      measure();
      schedule();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(track);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      outer.style.height = "";
    };
  }, []);

  return (
    <div ref={outerRef} className="relative">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-10 overflow-hidden">
        {heading}
        <Progress current={current} count={items.length} fillRef={fillRef} />
        <ol ref={trackRef} className="flex w-max items-stretch gap-10 will-change-transform">
          {items.map((item, index) => (
            <li key={item.title} className="w-[min(640px,46vw)] shrink-0" aria-current={index === current ? "step" : undefined}>
              <PromiseCard item={item} index={index} active={index === current} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Swipe({ items, heading }: { items: readonly Promise_[]; heading: ReactNode }) {
  const listRef = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);

  // The card nearest the left edge of the row is the current one.
  const onScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const cards = Array.from(list.children) as HTMLElement[];
    const left = list.getBoundingClientRect().left + parseFloat(getComputedStyle(list).scrollPaddingLeft || "0");
    let nearest = 0;
    cards.forEach((card, index) => {
      if (Math.abs(card.getBoundingClientRect().left - left) < Math.abs(cards[nearest].getBoundingClientRect().left - left)) nearest = index;
    });
    if (nearest !== current) setCurrent(nearest);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="mb-4">{heading}</div>
      <ol
        ref={listRef}
        onScroll={onScroll}
        data-pull-refresh="off"
        className="flex snap-x snap-mandatory items-stretch gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:gap-6 [&::-webkit-scrollbar]:hidden"
        style={{ paddingInline: EDGE, scrollPaddingInline: EDGE }}
        aria-label="Our promises"
      >
        {items.map((item, index) => (
          <li key={item.title} className="w-[85%] max-w-[440px] shrink-0 snap-start" aria-current={index === current ? "step" : undefined}>
            <PromiseCard item={item} index={index} active />
          </li>
        ))}
      </ol>
      {/* Progress brings its own page padding, matching the cards' left edge. */}
      <Progress current={current} count={items.length} />
    </div>
  );
}

/** "02 / 05" and a line that fills as you go: driven by scroll when pinned, by the current card otherwise. */
function Progress({ current, count, fillRef }: { current: number; count: number; fillRef?: React.Ref<HTMLSpanElement> }) {
  return (
    <div className="mx-auto flex w-full max-w-[1600px] items-center gap-5 px-6 lg:px-10 2xl:px-12" aria-hidden="true">
      <span className="font-serif text-2xl font-bold text-price tabular-nums">
        {String(current + 1).padStart(2, "0")}
        <span className="text-ink/35"> / {String(count).padStart(2, "0")}</span>
      </span>
      <span className="relative h-px flex-1 bg-ink/15">
        <span
          ref={fillRef}
          className={cn("absolute inset-0 origin-left bg-price", !fillRef && "transition-transform duration-300 ease-out")}
          style={fillRef ? { transform: "scaleX(0)" } : { transform: `scaleX(${count > 1 ? current / (count - 1) : 1})` }}
        />
      </span>
    </div>
  );
}

function PromiseCard({ item, index, active }: { item: Promise_; index: number; active: boolean }) {
  return (
    <article
      className="relative flex h-full flex-col overflow-hidden rounded-[4px] border border-ink/10 bg-card p-8 text-ink shadow-[0_20px_50px_-30px_rgb(58_20_22/0.45)] will-change-transform sm:p-10 lg:min-h-[22rem] lg:p-12"
      style={{ "--i": index } as CSSProperties}
    >
      {/* The number, large and faint in the corner. */}
      <span aria-hidden="true" className="absolute -top-4 right-4 font-serif text-[8rem] leading-none font-bold text-ink/[0.06] sm:text-[10rem]">
        {String(index + 1).padStart(2, "0")}
      </span>
      <span
        className={cn(
          "relative inline-flex size-16 items-center justify-center rounded-full border text-price transition-colors duration-500",
          active ? "border-price bg-price/10" : "border-price/40",
        )}
      >
        <LineIcon slug={item.icon} className="size-8" />
      </span>
      <h3 className="relative mt-8 font-serif text-3xl leading-tight font-bold sm:text-4xl">{item.title}</h3>
      <p className="relative mt-4 text-lg leading-relaxed text-ink/80">{item.text}</p>
    </article>
  );
}
