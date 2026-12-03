"use client";

import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function FilterDrawer({ children }: { children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <div className="lg:hidden">
      <Button type="button" variant="outline" onClick={() => dialogRef.current?.showModal()}>
        Filters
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
            onClick={() => dialogRef.current?.close()}
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {/* No side padding: each filter section pads itself, matching the sidebar. */}
        <div className="overflow-y-auto pb-5">{children}</div>
      </dialog>
    </div>
  );
}
