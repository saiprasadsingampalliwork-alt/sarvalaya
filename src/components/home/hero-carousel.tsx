"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { HeroSlide } from "@/content/home";

/** Time each slide stays on screen while the banner plays by itself. */
const SLIDE_MS = 7000;
/** A swipe must move at least this far sideways (pixels) to change slide. */
const SWIPE_PX = 50;

/**
 * Home page banner: up to three slides, each with its own photo and text, filling the first screen.
 * - Plays by itself (one slide every 7 seconds) and pauses while hovered, while anything inside has
 *   keyboard focus, and when the visitor presses Pause. It does not play by itself for visitors who
 *   prefer reduced motion.
 * - Arrows, dots and swiping (phones) change slide. Slides cross-fade.
 * - Only the visible slide can be reached with Tab or read by screen readers; when the banner is
 *   paused, slide changes are announced.
 * Photos sit on the right and the text on the left on every screen, the photo fading into the page
 * colour, so the text always sits on the plain page colour of either theme.
 */
export function HeroCarousel({ slides: allSlides }: { slides: HeroSlide[] }) {
  const slides = allSlides.slice(0, 3);
  const count = slides.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const go = useCallback(
    (index: number) => setActive(((index % count) + count) % count),
    [count],
  );

  const playing = count > 1 && !paused && !reduceMotion;
  const running = playing && !hovered && !focused;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => go(active + 1), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [running, active, go]);

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === "mouse") return;
    swipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5)
      go(active + (dx < 0 ? 1 : -1));
  }

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className="relative isolate grid touch-pan-y overflow-hidden bg-ground min-h-[24rem] sm:min-h-[30rem] lg:min-h-[calc(100lvh-4.5rem)]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setFocused(false);
      }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipeStart.current = null)}
    >
      {/* The page keeps one main heading; each slide's title is a sub-heading of it. */}
      <h1 className="sr-only">
        Sarvalaya – brass, copper and bronze for every Telugu home
      </h1>

      <div aria-live={playing ? "off" : "polite"} className="contents">
        {slides.map((slide, index) => {
          const current = index === active;
          return (
            <div
              key={slide.image + index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}`}
              aria-hidden={current ? undefined : true}
              inert={!current}
              className={cn(
                // All slides share one grid cell, so the tallest slide sets the banner's height.
                "relative col-start-1 row-start-1 flex transition-opacity duration-700 ease-out",
                current ? "z-10 opacity-100" : "z-0 opacity-0",
              )}
            >
              {/* Photo: the right-hand part of the banner on every screen, as on the web. Its left edge
                  fades out (a mask), so it melts into the page colour of either theme with no seam.
                  On phones the frame is narrower and shifted towards the idol, so the idol fills it. */}
              <div className="absolute inset-y-0 right-0 w-[56%] overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_40%)] sm:w-[58%] lg:w-[60%] lg:[mask-image:linear-gradient(to_right,transparent,#000_45%)]">
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  style={slide.focus ? { objectPosition: slide.focus } : undefined}
                  priority={index === 0}
                  // The other slides load straight away too, so their photo is ready when they come up.
                  loading={index === 0 ? undefined : "eager"}
                  sizes="(min-width: 1024px) 60vw, 60vw"
                  className={cn(
                    "object-cover object-[76%_center] transition-transform duration-[7000ms] ease-out lg:object-right",
                    current && !reduceMotion ? "scale-105" : "scale-100",
                  )}
                />
              </div>

              <Container className="relative flex w-full items-center pt-8 pb-20 sm:py-20 lg:py-28">
                {/* Text on the left, clear of the photo: just over half the width on phones. */}
                <div
                  className={cn(
                    "flex max-w-[54%] flex-col gap-3 sm:max-w-[48%] sm:gap-5 lg:max-w-xl",
                    current && "hero-slide-in",
                  )}
                >
                  <p className="text-[0.65rem] tracking-[0.08em] whitespace-nowrap text-gold sm:text-sm sm:whitespace-normal sm:tracking-[0.3em]">
                    {slide.eyebrow}
                  </p>
                  <h2 className="font-serif text-[1.85rem] leading-none font-bold text-cream sm:text-5xl lg:text-[4.25rem]">
                    {slide.title}
                    {slide.accent ? (
                      <span className="theme-accent"> {slide.accent}</span>
                    ) : null}
                  </h2>
                  {/* Phones show the first few lines of a long text, so every slide keeps one height. */}
                  <p className="line-clamp-4 text-sm leading-relaxed text-cream sm:line-clamp-none sm:text-lg">
                    {slide.text}
                  </p>
                  {/* Phones: the buttons stack, one per row, across the text column. */}
                  <div className="mt-1 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3.5">
                    <Button
                      href={slide.primary.href}
                      className="max-sm:min-h-10 max-sm:px-3 max-sm:text-sm"
                    >
                      {slide.primary.label}
                    </Button>
                    {slide.secondary ? (
                      <Button
                        href={slide.secondary.href}
                        variant="outline"
                        className="max-sm:min-h-10 max-sm:px-3 max-sm:text-sm"
                      >
                        {slide.secondary.label}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </Container>
            </div>
          );
        })}
      </div>

      {count > 1 ? (
        // At the foot of the banner on every screen. Phones leave out the arrows (swiping and the
        // dots do that job) to keep the pill small.
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
          <Container className="flex items-center gap-3 pb-4 sm:pb-6 lg:pb-8">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-line bg-ground/85 p-1 backdrop-blur-sm">
              <ControlButton
                label="Previous slide"
                onClick={() => go(active - 1)}
                className="max-sm:hidden"
              >
                <path d="m15 18-6-6 6-6" />
              </ControlButton>
              <div className="flex items-center px-1">
                {slides.map((slide, index) => (
                  <button
                    key={slide.image + index}
                    type="button"
                    onClick={() => go(index)}
                    aria-label={`Show slide ${index + 1} of ${count}: ${slide.title}${slide.accent ? ` ${slide.accent}` : ""}`}
                    aria-current={index === active ? "true" : undefined}
                    className="group inline-flex size-8 items-center justify-center"
                  >
                    <span
                      className={cn(
                        "block h-1.5 rounded-full transition-all duration-300",
                        index === active
                          ? "w-6 bg-gold"
                          : "w-1.5 bg-cream/50 group-hover:bg-cream",
                      )}
                    />
                  </button>
                ))}
              </div>
              <ControlButton
                label="Next slide"
                onClick={() => go(active + 1)}
                className="max-sm:hidden"
              >
                <path d="m9 18 6-6-6-6" />
              </ControlButton>
              {reduceMotion ? null : (
                <ControlButton
                  label={paused ? "Play slides" : "Pause slides"}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused ? (
                    <path d="M8 5.5v13l10-6.5z" />
                  ) : (
                    <path d="M9 5v14M15 5v14" />
                  )}
                </ControlButton>
              )}
            </div>
          </Container>
        </div>
      ) : null}
    </section>
  );
}

function ControlButton({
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
        "inline-flex size-9 items-center justify-center rounded-full text-gold transition-colors hover:bg-gold hover:text-ground",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </button>
  );
}
