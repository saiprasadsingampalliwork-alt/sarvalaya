"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Phones and tablets: a Filters button (with the number of filters in use) that opens the filters
 * in a side drawer. The drawer's footer stays in view while the filters scroll, with Clear all
 * (when anything is selected) and a button that closes the drawer to show the results.
 */
export function FilterDrawer({
  activeCount,
  total,
  clearHref,
  children,
}: {
  /** How many filters are in use. */
  activeCount: number;
  /** How many pieces match the current filters. */
  total: number;
  /** Where Clear all goes. */
  clearHref: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <div className="lg:hidden">
      <Button type="button" variant="outline" onClick={() => dialogRef.current?.showModal()}>
        Filters
        {activeCount > 0 ? (
          <span className="ml-2 inline-flex size-6 items-center justify-center rounded-full bg-gold text-xs font-semibold text-ground">
            {activeCount}
            <span className="sr-only"> in use</span>
          </span>
        ) : null}
      </Button>
      <dialog ref={dialogRef} className="filter-drawer" aria-labelledby="shop-filter-title">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id="shop-filter-title" className="font-serif text-3xl font-bold text-cream">
            Filters
          </h2>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center text-gold"
            aria-label="Close filters"
            onClick={close}
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {/* No side padding: each filter section pads itself, matching the sidebar. */}
        <div className="min-h-0 flex-1 overflow-y-auto pb-5">{children}</div>
        <div className="flex items-center gap-3 border-t border-line bg-ground px-5 py-4">
          {activeCount > 0 ? (
            <Link
              href={clearHref}
              className="inline-flex min-h-11 min-w-0 flex-1 basis-0 items-center justify-center border border-gold px-3 text-sm whitespace-nowrap text-gold transition-colors hover:bg-gold hover:text-ground"
            >
              Clear all
            </Link>
          ) : null}
          <Button type="button" onClick={close} className="min-w-0 flex-1 basis-0 px-3! text-sm! whitespace-nowrap" aria-live="polite">
            {total === 0 ? "No pieces" : `Show ${total} ${total === 1 ? "piece" : "pieces"}`}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
