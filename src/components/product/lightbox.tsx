"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/cn";

type LightboxImage = { url: string; alt: string };

const MAX_SCALE = 4;
/** Zoom level for a double tap / double click, or the zoom button. */
const TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;
const SWIPE_PX = 50;

/**
 * Full-screen photo viewer for the product gallery, so the fine detail of an idol can be seen.
 * - Zoom: pinch (touch), double tap / double click, the mouse wheel, the zoom button or + / - keys.
 *   Once zoomed, drag to look around.
 * - Change photo: arrows, swipe (when not zoomed) or the left / right keys. Escape closes it.
 */
export function Lightbox({
  images,
  name,
  index,
  open,
  onIndexChange,
  onClose,
}: {
  images: LightboxImage[];
  name: string;
  index: number;
  open: boolean;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = images.length;
  const go = useCallback((next: number) => onIndexChange((next + count) % count), [count, onIndexChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    // Stop the page behind from scrolling while the viewer is open.
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const image = images[index];

  return (
    <dialog
      ref={dialogRef}
      className="lightbox"
      aria-label={`Photos of ${name}`}
      onClose={onClose}
      onKeyDown={(event) => {
        if (count > 1 && event.key === "ArrowRight") go(index + 1);
        if (count > 1 && event.key === "ArrowLeft") go(index - 1);
      }}
    >
      {open && image ? (
        <>
          {/* The key gives each photo a fresh, unzoomed view. */}
          <ZoomView key={index} image={image} onSwipe={count > 1 ? (step) => go(index + step) : undefined} />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 sm:p-5">
            {count > 1 ? (
              <p className="pointer-events-auto rounded-full bg-ground/80 px-3 py-1.5 text-sm text-cream" aria-live="polite">
                {index + 1} / {count}
              </p>
            ) : (
              <span />
            )}
            <RoundButton label="Close" onClick={onClose} className="pointer-events-auto">
              <path d="M6 6l12 12M18 6 6 18" />
            </RoundButton>
          </div>

          {count > 1 ? (
            <>
              <RoundButton label="Previous photo" onClick={() => go(index - 1)} className="absolute top-1/2 left-3 -translate-y-1/2 sm:left-5">
                <path d="m15 18-6-6 6-6" />
              </RoundButton>
              <RoundButton label="Next photo" onClick={() => go(index + 1)} className="absolute top-1/2 right-3 -translate-y-1/2 sm:right-5">
                <path d="m9 18 6-6-6-6" />
              </RoundButton>
            </>
          ) : null}

        </>
      ) : null}
    </dialog>
  );
}

/** One photo that can be zoomed and dragged around. */
function ZoomView({ image, onSwipe }: { image: LightboxImage; onSwipe?: (step: 1 | -1) => void }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const view = useRef({ scale: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    startX: number;
    startY: number;
    viewX: number;
    viewY: number;
    pinchDist: number;
    pinchMidX: number;
    pinchMidY: number;
    moved: boolean;
    pinched: boolean;
  } | null>(null);
  const lastTap = useRef(0);
  const [zoomed, setZoomed] = useState(false);
  const [dragging, setDragging] = useState(false);

  const apply = useCallback((animate = false) => {
    const frame = frameRef.current;
    const layer = layerRef.current;
    if (!frame || !layer) return;
    const { scale } = view.current;
    // Keep the photo covering its frame: it can't be dragged past its own edges.
    const limitX = ((scale - 1) * frame.clientWidth) / 2;
    const limitY = ((scale - 1) * frame.clientHeight) / 2;
    view.current.x = Math.max(-limitX, Math.min(limitX, view.current.x));
    view.current.y = Math.max(-limitY, Math.min(limitY, view.current.y));
    layer.style.transition = animate ? "transform 250ms ease-out" : "none";
    layer.style.transform = `translate3d(${view.current.x}px, ${view.current.y}px, 0) scale(${scale})`;
    setZoomed(scale > 1.01);
  }, []);

  /** Zooms to `scale`, keeping the point under (clientX, clientY) where it is. */
  const zoomTo = useCallback(
    (scale: number, clientX?: number, clientY?: number, animate = false) => {
      const frame = frameRef.current;
      if (!frame) return;
      const next = Math.max(1, Math.min(MAX_SCALE, scale));
      const rect = frame.getBoundingClientRect();
      const px = (clientX ?? rect.left + rect.width / 2) - (rect.left + rect.width / 2);
      const py = (clientY ?? rect.top + rect.height / 2) - (rect.top + rect.height / 2);
      const ratio = next / view.current.scale;
      view.current = { scale: next, x: px - (px - view.current.x) * ratio, y: py - (py - view.current.y) * ratio };
      apply(animate);
    },
    [apply],
  );

  // The wheel zooms (a non-passive listener, so the page doesn't scroll instead).
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomTo(view.current.scale * Math.exp(-event.deltaY * 0.002), event.clientX, event.clientY);
    };
    frame.addEventListener("wheel", onWheel, { passive: false });
    return () => frame.removeEventListener("wheel", onWheel);
  }, [zoomTo]);

  // + and - keys zoom in and out around the middle.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "+" || event.key === "=") zoomTo(view.current.scale * 1.5, undefined, undefined, true);
      if (event.key === "-") zoomTo(view.current.scale / 1.5, undefined, undefined, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomTo]);

  function pinchInfo() {
    const [a, b] = [...pointers.current.values()];
    return { dist: Math.hypot(a.x - b.x, a.y - b.y), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // The pointer is already gone; carry on without capture.
    }
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const { dist, midX, midY } = pinchInfo();
      gesture.current = { ...(gesture.current ?? { startX: midX, startY: midY, viewX: 0, viewY: 0, moved: true }), pinchDist: dist, pinchMidX: midX, pinchMidY: midY, pinched: true };
    } else if (pointers.current.size === 1) {
      gesture.current = {
        startX: event.clientX,
        startY: event.clientY,
        viewX: view.current.x,
        viewY: view.current.y,
        pinchDist: 0,
        pinchMidX: 0,
        pinchMidY: 0,
        moved: false,
        pinched: false,
      };
      setDragging(true);
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g) return;

    if (pointers.current.size === 2) {
      // Pinch: zoom by how far the fingers spread, and follow their midpoint.
      const { dist, midX, midY } = pinchInfo();
      if (g.pinchDist > 0) {
        view.current.x += midX - g.pinchMidX;
        view.current.y += midY - g.pinchMidY;
        zoomTo(view.current.scale * (dist / g.pinchDist), midX, midY);
      }
      g.pinchDist = dist;
      g.pinchMidX = midX;
      g.pinchMidY = midY;
      return;
    }

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true;
    if (view.current.scale > 1.01) {
      // Zoomed: drag to look around.
      view.current.x = g.viewX + dx;
      view.current.y = g.viewY + dy;
      apply();
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0) {
      // One finger lifted from a pinch: carry on dragging with the other.
      const [rest] = [...pointers.current.values()];
      if (g) Object.assign(g, { startX: rest.x, startY: rest.y, viewX: view.current.x, viewY: view.current.y, pinchDist: 0 });
      return;
    }
    setDragging(false);
    gesture.current = null;
    if (!g) return;

    if (view.current.scale < 1.05) zoomTo(1, undefined, undefined, true);

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    if (!g.pinched && view.current.scale <= 1.01 && onSwipe && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
      onSwipe(dx < 0 ? 1 : -1);
      return;
    }

    // A double tap (or double click) zooms in on that spot, or back out.
    if (!g.moved && !g.pinched) {
      const now = event.timeStamp;
      if (now - lastTap.current < DOUBLE_TAP_MS) {
        lastTap.current = 0;
        if (view.current.scale > 1.01) zoomTo(1, undefined, undefined, true);
        else zoomTo(TAP_SCALE, event.clientX, event.clientY, true);
      } else {
        lastTap.current = now;
      }
    }
  }

  function onPointerCancel(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
    }
  }

  return (
    <>
      <div
        ref={frameRef}
        className={cn(
          "absolute inset-0 touch-none overflow-hidden select-none",
          zoomed ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <div ref={layerRef} className="absolute inset-0 origin-center will-change-transform">
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="100vw"
            quality={90}
            draggable={false}
            className="object-contain p-4 sm:p-14"
          />
        </div>
      </div>
      {zoomed ? null : (
        <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-xs tracking-[0.1em] text-cream/75">
          <span className="hidden [@media(hover:hover)]:inline">Double-click or scroll to zoom</span>
          <span className="[@media(hover:hover)]:hidden">Pinch or double-tap to zoom</span>
        </p>
      )}
      <RoundButton
        label={zoomed ? "Zoom out" : "Zoom in"}
        onClick={() => zoomTo(zoomed ? 1 : TAP_SCALE, undefined, undefined, true)}
        className="absolute right-3 bottom-12 sm:right-5 sm:bottom-5"
      >
        <circle cx="11" cy="11" r="6.5" />
        <path d="m20 20-4.2-4.2M8 11h6" />
        {zoomed ? null : <path d="M11 8v6" />}
      </RoundButton>
    </>
  );
}

function RoundButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "z-10 inline-flex size-11 items-center justify-center rounded-full border border-line bg-ground/85 text-gold backdrop-blur-sm transition-colors hover:bg-gold hover:text-ground",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}
