"use client";

import { useState, type CSSProperties } from "react";
import { useInView } from "@/components/motion/use-in-view";
import { Stars } from "@/components/ui/stars";
import type { RatingSummary, SampleReview } from "@/content/sample-reviews";
import { cn } from "@/lib/cn";

// Reviews shown before "Show all".
const FIRST = 4;

/**
 * The reviews section of a product page. On the left, the average rating, the stars and a bar
 * for each star level (the bars fill in when the section scrolls into view), staying in view on
 * desktop; on the right, the reviews, the first few shown and the rest behind "Show all".
 * `sample` adds a small note that these are placeholder reviews.
 */
export function Reviews({ summary, reviews, sample }: { summary: RatingSummary; reviews: readonly SampleReview[]; sample: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>("0px 0px -20% 0px");
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? reviews : reviews.slice(0, FIRST);

  return (
    <div ref={ref} className="reviews mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] xl:gap-20" data-revealed={inView ? "true" : undefined}>
      <div className="lg:sticky lg:top-8">
        <div className="flex items-end gap-5">
          <span className="font-serif text-7xl leading-[0.8] font-bold text-gold tabular-nums">{summary.average.toFixed(1)}</span>
          <span className="flex flex-col gap-1.5 pb-1">
            <Stars rating={summary.average} starClassName="size-5" />
            <span className="text-sm text-cream/75">
              Based on {summary.count} {summary.count === 1 ? "review" : "reviews"}
            </span>
          </span>
        </div>

        <ul className="mt-8 flex flex-col gap-2.5" aria-label="Ratings by number of stars">
          {summary.breakdown.map((count, index) => {
            const stars = 5 - index;
            const share = summary.count ? count / summary.count : 0;
            return (
              <li key={stars} className="flex items-center gap-3 text-sm text-cream/80">
                <span className="w-12 shrink-0 tabular-nums">
                  {stars} star<span className="sr-only">s:</span>
                </span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-cream/10" aria-hidden="true">
                  <span className="review-bar absolute inset-0 origin-left rounded-full bg-gold" style={{ "--share": share, "--i": index } as CSSProperties} />
                </span>
                <span className="w-6 shrink-0 text-right tabular-nums">{count}</span>
              </li>
            );
          })}
        </ul>

        <p className="mt-8 border-t border-line pt-6 text-sm leading-relaxed text-cream/70">
          Bought this from us? You can review it once your order has been delivered.
        </p>
        {sample ? (
          <p className="mt-4 inline-flex items-center gap-2 border border-gold/40 px-3 py-1.5 text-xs tracking-[0.08em] text-gold/90 uppercase">
            Sample reviews · shown while our store is being set up
          </p>
        ) : null}
      </div>

      <div>
        <ul className="flex flex-col">
          {shown.map((review, index) => (
            <li
              key={review.id}
              className="review-item border-t border-line py-8 first:border-t-0 first:pt-0"
              style={{ "--i": index < FIRST ? index : 0 } as CSSProperties}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Stars rating={review.rating} />
                <h3 className="font-serif text-2xl leading-tight font-bold text-cream">{review.title}</h3>
              </div>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-cream/85">{review.body}</p>
              <p className="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-cream/60">
                {/* Initial in a small gold circle, then name, city and month. */}
                <span aria-hidden="true" className="inline-flex size-8 items-center justify-center rounded-full border border-gold/50 font-serif text-base font-bold text-gold">
                  {review.name.slice(0, 1)}
                </span>
                <span className="font-semibold text-cream/85">{review.name}</span>
                <span aria-hidden="true">·</span>
                <span>{review.city}</span>
                <span aria-hidden="true">·</span>
                <span>{review.date}</span>
              </p>
            </li>
          ))}
        </ul>

        {reviews.length > FIRST ? (
          <button
            type="button"
            onClick={() => setShowAll((all) => !all)}
            aria-expanded={showAll}
            className={cn(
              "mt-2 inline-flex min-h-11 items-center gap-2 border border-gold px-6 text-gold transition-colors hover:bg-gold hover:text-ground",
            )}
          >
            {showAll ? "Show fewer reviews" : `Show all ${reviews.length} reviews`}
            <svg viewBox="0 0 20 20" className={cn("size-4 transition-transform duration-300", showAll && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M5 8l5 5 5-5" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}
