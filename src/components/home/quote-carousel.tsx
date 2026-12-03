"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

type Quote = { quote: string; name: string };

const INTERVAL_MS = 7000;

/**
 * Voices of Devotees: one large quote at a time with arrows and dots. It moves on by itself
 * every few seconds, pausing while hovered or focused, and never for reduced motion.
 */
export function QuoteCarousel({ quotes }: { quotes: readonly Quote[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [announce, setAnnounce] = useState(false);
  const count = quotes.length;

  useEffect(() => {
    if (count < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % count), INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [index, paused, count]);

  const current = quotes[index];
  if (!current) return null;

  function go(next: number) {
    setAnnounce(true);
    setIndex((next + count) % count);
  }

  return (
    <div
      className="mx-auto mt-10 max-w-4xl text-center"
      role="region"
      aria-roledescription="carousel"
      aria-label="Voices of devotees"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span aria-hidden="true" className="block font-serif text-8xl leading-none text-gold">
        “
      </span>
      {/* Only announce changes the visitor asked for, not the automatic ones. */}
      <figure key={index} aria-live={announce ? "polite" : "off"} className="motion-safe:animate-[fade-in_700ms_ease-out]">
        <blockquote className="font-serif text-3xl leading-snug text-cream sm:text-4xl">{current.quote}</blockquote>
        <figcaption className="mt-6 text-sm font-semibold tracking-[0.16em] text-gold uppercase">{current.name}</figcaption>
      </figure>
      {count > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-4">
          <NavButton label="Previous quote" onClick={() => go(index - 1)} flip />
          <div className="flex items-center">
            {quotes.map((quote, dot) => (
              <button
                key={quote.name}
                type="button"
                aria-label={`Quote ${dot + 1} of ${count}`}
                aria-current={dot === index ? "true" : undefined}
                onClick={() => go(dot)}
                className="inline-flex size-11 items-center justify-center"
              >
                <span className={cn("block h-1.5 rounded-full transition-all duration-300", dot === index ? "w-6 bg-gold" : "w-1.5 bg-cream/40")} />
              </button>
            ))}
          </div>
          <NavButton label="Next quote" onClick={() => go(index + 1)} />
        </div>
      ) : null}
    </div>
  );
}

function NavButton({ label, onClick, flip = false }: { label: string; onClick: () => void; flip?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-11 items-center justify-center rounded-full border border-gold text-gold transition-colors duration-200 hover:bg-gold hover:text-ground"
    >
      <svg viewBox="0 0 24 24" className={cn("size-5", flip && "rotate-180")} aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
