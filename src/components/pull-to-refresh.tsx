"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/cn";

// How far the finger has to pull (after resistance) before letting go refreshes the page.
const THRESHOLD = 72;
// The emblem stops following the finger past this point.
const MAX_PULL = 120;
// The pull moves at half the finger's speed, so it feels weighted like a native one.
const RESISTANCE = 0.5;
// Keep the spinner up at least this long, so a fast refresh still reads as "done".
const MIN_SPIN_MS = 700;
// Size of the emblem disc, used to start it just above the top of the screen.
const DISC = 48;

/**
 * Pull down at the top of any page on a touch screen to refresh it, with the Sarvalaya emblem
 * as the indicator. The browser's own pull to refresh is switched off on touch screens in
 * globals.css, so the two never show together. Pulls that start inside an open dialog (the
 * filter drawer) or an element marked `data-pull-refresh="off"` are left alone.
 */
export function PullToRefresh() {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [isPending, startTransition] = useTransition();
  const spinStarted = useRef(0);

  // Touch state lives in refs: it changes on every finger move and the listeners are set up once.
  const gesture = useRef<{ startX: number; startY: number; active: boolean; decided: boolean } | null>(null);
  const pullRef = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => {
    function onTouchStart(event: TouchEvent) {
      if (busyRef.current || event.touches.length !== 1 || window.scrollY > 0) return;
      const target = event.target as Element | null;
      if (target?.closest("dialog[open], [data-pull-refresh='off']")) return;
      const touch = event.touches[0];
      gesture.current = { startX: touch.clientX, startY: touch.clientY, active: false, decided: false };
    }

    function onTouchMove(event: TouchEvent) {
      const state = gesture.current;
      if (!state) return;
      const touch = event.touches[0];
      const dx = touch.clientX - state.startX;
      const dy = touch.clientY - state.startY;

      if (!state.decided) {
        // Wait for a few pixels of movement, then commit: a sideways swipe (carousels) or an
        // upward scroll is not a pull.
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        state.decided = true;
        state.active = dy > 0 && Math.abs(dy) > Math.abs(dx) && window.scrollY <= 0;
        if (!state.active) {
          gesture.current = null;
          return;
        }
        setDragging(true);
      }

      const next = Math.max(0, Math.min(MAX_PULL, dy * RESISTANCE));
      pullRef.current = next;
      setPull(next);
    }

    function onTouchEnd() {
      const state = gesture.current;
      gesture.current = null;
      if (!state?.active) return;
      setDragging(false);

      if (pullRef.current >= THRESHOLD) {
        busyRef.current = true;
        spinStarted.current = Date.now();
        pullRef.current = THRESHOLD;
        setPull(THRESHOLD);
        setRefreshing(true);
        // Fetches the page's data again from the server, keeping the scroll position and cart.
        startTransition(() => router.refresh());
      } else {
        pullRef.current = 0;
        setPull(0);
      }
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [router]);

  // Once the refresh has finished (and the spinner has been seen), tuck the emblem away.
  useEffect(() => {
    if (!refreshing || isPending) return;
    const wait = Math.max(0, MIN_SPIN_MS - (Date.now() - spinStarted.current));
    const timer = window.setTimeout(() => {
      setRefreshing(false);
      busyRef.current = false;
      pullRef.current = 0;
      setPull(0);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [refreshing, isPending]);

  const following = dragging && !refreshing;
  const progress = Math.min(1, pull / THRESHOLD);
  const ready = pull >= THRESHOLD;

  return (
    <>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none fixed top-0 left-1/2 z-50 lg:hidden",
          // While the finger is down the emblem tracks it exactly; afterwards it eases into place.
          !following && "transition-[transform,opacity] duration-300 ease-out",
        )}
        style={{
          transform: `translate(-50%, ${pull - DISC}px)`,
          opacity: pull > 0 ? Math.max(0.35, progress) : 0,
        }}
      >
        <span
          className={cn(
            "mt-3 flex items-center justify-center rounded-full border bg-band shadow-lg transition-colors duration-200",
            ready ? "border-gold" : "border-line",
          )}
          style={{ width: DISC, height: DISC }}
        >
          {/* The emblem turns with the pull, then keeps spinning while the page refreshes. */}
          <span className="block" style={{ transform: refreshing ? undefined : `rotate(${pull * 3}deg)` }}>
            <BrandMark spinning={refreshing} className={cn("size-9", refreshing && "[&>img:first-child]:motion-safe:animate-[spin_1.1s_linear_infinite]")} />
          </span>
        </span>
      </div>
      <p role="status" className="sr-only">
        {refreshing ? "Refreshing the page" : ""}
      </p>
    </>
  );
}
