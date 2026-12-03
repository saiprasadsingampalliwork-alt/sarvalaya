"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * A row of cards that scrolls sideways (swipe, trackpad, or the arrow buttons).
 * Pass each card as a child; they snap into place as the row scrolls.
 */
export function CarouselTrack({ label, children }: { label: string; children: ReactNode[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setEdges({ start: track.scrollLeft <= 4, end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  function move(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <div className="relative">
      <ul
        ref={trackRef}
        onScroll={measure}
        aria-label={label}
        className="-mx-6 flex snap-x snap-mandatory scroll-px-6 gap-4 overflow-x-auto scroll-smooth px-6 pb-4 lg:scroll-px-10 2xl:scroll-px-12 [scrollbar-width:none] lg:-mx-10 lg:px-10 xl:gap-5 2xl:-mx-12 2xl:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, index) => (
          <li key={index} className="w-[78%] shrink-0 snap-start min-[480px]:w-[46%] md:w-[31%] lg:w-[23%] xl:w-[19%]">
            {child}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end gap-2">
        <ArrowButton direction={-1} disabled={edges.start} onClick={() => move(-1)} />
        <ArrowButton direction={1} disabled={edges.end} onClick={() => move(1)} />
      </div>
    </div>
  );
}

function ArrowButton({ direction, disabled, onClick }: { direction: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === 1 ? "Show more" : "Show previous"}
      className="inline-flex size-11 items-center justify-center rounded-full border border-gold text-gold transition-colors duration-200 hover:bg-gold hover:text-ground disabled:pointer-events-none disabled:opacity-35"
    >
      <svg viewBox="0 0 24 24" className={cn("size-5", direction === -1 && "rotate-180")} aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** Tabs that switch between panels; used for New arrivals / Best sellers. */
export function ShelfTabs({ tabs }: { tabs: Array<{ id: string; label: string; content: ReactNode }> }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const baseId = useId();

  function focusTab(index: number) {
    const next = tabs[(index + tabs.length) % tabs.length];
    if (!next) return;
    setActive(next.id);
    document.getElementById(`${baseId}-${next.id}`)?.focus();
  }

  return (
    <div className="mt-10">
      <div role="tablist" aria-label="Choose a list" className="flex justify-center gap-6">
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              id={`${baseId}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-${tab.id}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") focusTab(index + 1);
                if (event.key === "ArrowLeft") focusTab(index - 1);
              }}
              className={cn(
                "inline-flex min-h-11 items-center border-b-2 font-serif text-2xl font-bold transition-colors duration-200",
                selected ? "border-gold text-gold" : "border-transparent text-cream/70 hover:text-gold",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${baseId}-${tab.id}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-${tab.id}`}
          hidden={tab.id !== active}
          className="mt-8 motion-safe:animate-[fade-in_500ms_ease-out]"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
