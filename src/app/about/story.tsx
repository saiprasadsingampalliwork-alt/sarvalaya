"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/brand-mark";
import { useScrollFrame } from "@/components/motion/use-in-view";
import { cn } from "@/lib/cn";
import { Sketch, type SketchName } from "./sketches";

type Photo = { readonly url: string; readonly alt: string };
type Moment = {
  readonly mark: string;
  readonly title: string;
  readonly highlight?: string;
  readonly badge?: string;
  readonly text: string;
  readonly sketches: readonly { readonly name: SketchName; readonly label: string }[];
};
type Tone = "cream" | "saffron" | "band";
type Chapter = {
  readonly id: string;
  readonly name: string;
  readonly range: string;
  readonly split: readonly [string, string] | readonly string[];
  readonly tone: Tone;
  readonly moments: readonly Moment[];
};
type Story = {
  readonly opening: { readonly left: string; readonly right: string; readonly image: Photo; readonly text: string };
  readonly chapters: readonly Chapter[];
  readonly closing: {
    readonly eyebrow: string;
    readonly title: string;
    readonly text: string;
    readonly links: readonly { readonly label: string; readonly href: string }[];
  };
};

// Colours for each chapter. Literal class strings so Tailwind generates them.
const tones: Record<Tone, { bg: string; text: string; accent: string; muted: string }> = {
  cream: { bg: "bg-paper", text: "text-ink", accent: "text-price", muted: "text-ink/70" },
  saffron: { bg: "bg-saffron", text: "text-on-saffron", accent: "text-on-saffron", muted: "text-on-saffron/90" },
  band: { bg: "bg-band", text: "text-cream", accent: "text-gold", muted: "text-cream/70" },
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/**
 * Calls `onProgress` with how far a pinned block has scrolled: 0 when its top reaches the top
 * of the screen (or `lead` screens earlier, so it can start while still scrolling in), 1 when
 * its bottom reaches the bottom. Does nothing with reduced motion, so everything stays in its
 * finished, readable state.
 */
function usePinProgress(onProgress: (progress: number) => void, lead = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -50 || rect.top > window.innerHeight + 50) return;
    const start = lead * window.innerHeight;
    onProgress(clamp((start - rect.top) / Math.max(1, rect.height - window.innerHeight + start)));
  }, [onProgress, lead]);
  useScrollFrame(update);
  return ref;
}

/**
 * The family story as a long vertical scroll, inspired by editorial "history" pages:
 * an opening with the words "Since 1977" parting around a framed photo, then three chapters.
 * Each chapter opens with a full screen title (a circle of colour, edged by the emblem's
 * mandala ring, grows to fill the screen while the year splits apart around the title), then
 * its moments scroll past a giant sticky year, with pairs of line sketches drawing themselves beside them.
 */
export function Story({ story }: { story: Story }) {
  return (
    <div>
      <Opening opening={story.opening} chapters={story.chapters} />
      {story.chapters.map((chapter, index) => (
        <ChapterBlock
          key={chapter.id}
          chapter={chapter}
          number={index + 1}
          // The title screen sits on the previous chapter's colour, so one colour takes over from the next.
          behind={index > 0 ? story.chapters[index - 1].tone : undefined}
          closing={index === story.chapters.length - 1 ? story.closing : undefined}
        />
      ))}
    </div>
  );
}

function Opening({ opening, chapters }: { opening: Story["opening"]; chapters: Story["chapters"] }) {
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);

  // The two words part and the photo grows as the opening scrolls through the pinned screen.
  const ref = usePinProgress(
    useCallback((progress: number) => {
      // Only pinned on large screens; on phones the opening simply scrolls.
      if (window.innerWidth < 1024) progress = 0;
      const shift = progress * 18;
      if (leftRef.current) leftRef.current.style.transform = `translate3d(${-shift}vw, 0, 0)`;
      if (rightRef.current) rightRef.current.style.transform = `translate3d(${shift}vw, 0, 0)`;
      if (photoRef.current) photoRef.current.style.transform = `scale(${(1 + progress * 0.18).toFixed(3)}) rotate(${(-2 + progress * 2).toFixed(2)}deg)`;
    }, []),
  );

  return (
    <div ref={ref} className="relative lg:h-[180vh]">
      <div className="flex flex-col items-center justify-center gap-10 overflow-hidden py-16 lg:sticky lg:top-0 lg:h-[100svh] lg:py-0">
        <div className="flex w-full items-center justify-center gap-4 sm:gap-8">
          <span
            ref={leftRef}
            className="font-serif text-[clamp(3.5rem,13vw,13rem)] leading-none font-bold text-gold will-change-transform"
          >
            {opening.left}
          </span>
          <div ref={photoRef} className="relative w-[22vw] max-w-[260px] min-w-[96px] -rotate-2 border-2 border-gold bg-ground p-1.5 will-change-transform">
            <div className="relative aspect-[3/4]">
              <Image src={opening.image.url} alt={opening.image.alt} fill className="object-cover" sizes="260px" />
            </div>
          </div>
          <span
            ref={rightRef}
            className="font-serif text-[clamp(3.5rem,13vw,13rem)] leading-none font-bold text-gold will-change-transform"
          >
            {opening.right}
          </span>
        </div>
        {/* The chapters, like a contents page, each linking to its title screen. */}
        <ol className="flex flex-col items-center gap-1 px-6 text-center">
          {chapters.map((chapter, index) => (
            <li key={chapter.id}>
              <a href={`#${chapter.id}`} className="group inline-flex min-h-11 items-baseline gap-3 text-cream">
                <span className="text-xs font-semibold tracking-[0.2em] text-gold">{String(index + 1).padStart(2, "0")}</span>
                <span className="font-serif text-2xl font-bold transition-colors group-hover:text-gold sm:text-4xl">{chapter.name}</span>
                <span className="text-xs tracking-[0.12em] text-cream/60 sm:text-sm">{chapter.range}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className="max-w-xl px-6 text-center text-lg leading-relaxed text-cream/85">{opening.text}</p>
      </div>
    </div>
  );
}

function ChapterBlock({ chapter, number, behind, closing }: { chapter: Chapter; number: number; behind?: Tone; closing?: Story["closing"] }) {
  const tone = tones[chapter.tone];
  return (
    <section id={chapter.id} aria-labelledby={`${chapter.id}-title`} className="scroll-mt-0">
      <ChapterTitle chapter={chapter} number={number} behind={behind} />
      <div className={cn(tone.bg, tone.text)}>
        <Moments chapter={chapter} />
        {closing ? <Closing closing={closing} /> : null}
      </div>
    </section>
  );
}

// Each chapter's title screen opens in its own way, so the three don't feel the same.
type Reveal = "circle" | "curtain" | "doors";
const reveals: Reveal[] = ["circle", "curtain", "doors"];

/**
 * The chapter's title screen, pinned while it plays. The chapter's colour takes over the screen,
 * then the year halves and the chapter name arrive, each chapter differently:
 * - circle: a circle grows from the middle, the emblem's mandala ring riding on its edge; the
 *   year halves slide in from the sides and the name rises.
 * - curtain: the colour rises from the bottom behind a gold edge; "20" drops from above, "17"
 *   comes up from below, and the name's letters draw together from wide spacing.
 * - doors: the colour opens from a line in the middle like two doors, gold lines on their
 *   edges; the year halves come into focus from a blur and the name settles from large.
 */
function ChapterTitle({ chapter, number, behind }: { chapter: Chapter; number: number; behind?: Tone }) {
  const tone = tones[chapter.tone];
  const panelRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLImageElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);

  const edgeRef = useRef<HTMLSpanElement>(null);
  const reveal = reveals[(number - 1) % reveals.length];

  const ref = usePinProgress(
    useCallback(
      (progress: number) => {
        const panel = panelRef.current;
        const ring = ringRef.current;
        const edge = edgeRef.current;
        const left = leftRef.current;
        const right = rightRef.current;
        const title = titleRef.current;
        if (!panel || !ring || !edge || !left || !right || !title) return;

        const grow = clamp(progress / 0.45); // the colour taking over the screen
        const part = clamp((progress - 0.35) / 0.4); // the year halves arriving
        const rise = clamp((progress - 0.45) / 0.35); // the chapter name arriving
        const edgeFade = (1 - clamp((grow - 0.85) / 0.15)).toFixed(3);

        if (reveal === "circle") {
          const reach = Math.hypot(window.innerWidth, window.innerHeight) / 2;
          const radius = 40 + grow * (reach - 40);
          panel.style.clipPath = `circle(${radius.toFixed(0)}px at 50% 50%)`;
          ring.style.width = ring.style.height = `${(radius * 2.1).toFixed(0)}px`;
          ring.style.opacity = (0.9 * (1 - clamp((grow - 0.75) / 0.25))).toFixed(3);
          ring.style.transform = `translate(-50%, -50%) rotate(${(progress * 120).toFixed(1)}deg)`;
          left.style.transform = `translate3d(${(-(1 - part) * 18).toFixed(2)}vw, 0, 0)`;
          right.style.transform = `translate3d(${((1 - part) * 18).toFixed(2)}vw, 0, 0)`;
          title.style.transform = `translate3d(0, ${((1 - rise) * 8).toFixed(2)}vh, 0)`;
        } else if (reveal === "curtain") {
          const top = (1 - grow) * 100;
          panel.style.clipPath = `inset(${top.toFixed(2)}% 0 0 0)`;
          edge.style.cssText = `top:${top.toFixed(2)}%;left:0;right:0;height:0;border-top:2px solid var(--gold);opacity:${edgeFade}`;
          left.style.transform = `translate3d(0, ${(-(1 - part) * 45).toFixed(2)}vh, 0)`;
          right.style.transform = `translate3d(0, ${((1 - part) * 45).toFixed(2)}vh, 0)`;
          title.style.transform = "none";
          title.style.letterSpacing = `${((1 - rise) * 0.35).toFixed(3)}em`;
        } else {
          const side = (1 - grow) * 50;
          panel.style.clipPath = `inset(0 ${side.toFixed(2)}% 0 ${side.toFixed(2)}%)`;
          edge.style.cssText = `top:0;bottom:0;left:${side.toFixed(2)}%;right:${side.toFixed(2)}%;border-left:2px solid var(--gold);border-right:2px solid var(--gold);opacity:${edgeFade}`;
          const blur = ((1 - part) * 14).toFixed(1);
          left.style.filter = right.style.filter = `blur(${blur}px)`;
          left.style.transform = right.style.transform = `scale(${(0.7 + part * 0.3).toFixed(3)})`;
          title.style.transform = `scale(${(1.45 - rise * 0.45).toFixed(3)})`;
        }
        left.style.opacity = right.style.opacity = part.toFixed(3);
        title.style.opacity = rise.toFixed(3);
      },
      [reveal],
    ),
    // Start while the title screen is still coming up the bottom half of the screen.
    0.5,
  );

  return (
    <div ref={ref} className={cn("relative h-[200vh]", behind ? tones[behind].bg : "bg-ground")}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={panelRef} className={cn("absolute inset-0 flex items-center justify-center", tone.bg, tone.text)}>
          <div className="flex w-full items-center justify-between gap-2 px-4 sm:px-10">
            <span ref={leftRef} aria-hidden="true" className={cn("font-serif text-[clamp(4rem,17vw,16rem)] leading-none font-bold opacity-90", tone.accent)}>
              {chapter.split[0]}
            </span>
            <div ref={titleRef} className="flex flex-col items-center text-center">
              <p className={cn("text-xs font-semibold tracking-[0.25em] uppercase sm:text-sm", tone.muted)}>
                Chapter {String(number).padStart(2, "0")} · {chapter.range}
              </p>
              <h3 id={`${chapter.id}-title`} className="mt-4 font-serif text-[clamp(2.75rem,8vw,8rem)] leading-[0.92] font-bold">
                {chapter.name.split(" ").map((word) => (
                  <span key={word} className="block">
                    {word}
                  </span>
                ))}
              </h3>
            </div>
            <span ref={rightRef} aria-hidden="true" className={cn("font-serif text-[clamp(4rem,17vw,16rem)] leading-none font-bold opacity-90", tone.accent)}>
              {chapter.split[1]}
            </span>
          </div>
        </div>
        {/* The gold edge of the curtain or the doors. Hidden until scripts place it. */}
        <span ref={edgeRef} aria-hidden="true" className="pointer-events-none absolute opacity-0" />
        {/* The mandala ring on the edge of the growing circle. Hidden until scripts size it. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={ringRef}
          src="/assets/logos/sarvalaya-logo-ring.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 opacity-0"
          style={{ width: 0, height: 0 }}
        />
      </div>
    </div>
  );
}

/** The chapter's moments, scrolling past a giant year that stays put and rolls to the next. */
function Moments({ chapter }: { chapter: Chapter }) {
  const tone = tones[chapter.tone];
  const [current, setCurrent] = useState(0);
  const itemsRef = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.index));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    for (const item of itemsRef.current) if (item) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  const mark = chapter.moments[current]?.mark ?? chapter.moments[0]?.mark;

  return (
    <div className="mx-auto grid w-full max-w-[1600px] gap-10 px-6 lg:grid-cols-12 lg:px-10 2xl:px-12">
      {/* Sticky on large screens; on phones each moment shows its own year instead. */}
      <div className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-0 flex h-[100svh] items-center">
          <p aria-hidden="true" className={cn("overflow-hidden font-serif text-[clamp(7rem,13vw,15rem)] leading-[0.88] font-bold", tone.accent)}>
            {/* The key restarts the roll each time the year changes. */}
            <span key={mark} className="block motion-safe:animate-[year-roll_700ms_cubic-bezier(0.2,0.7,0.2,1)]">
              {mark}
            </span>
          </p>
        </div>
      </div>
      <ol className="lg:col-span-7">
        {chapter.moments.map((moment, index) => (
          <li
            key={moment.title}
            ref={(el) => {
              itemsRef.current[index] = el;
            }}
            data-index={index}
            className="flex min-h-[85vh] flex-col justify-center py-16"
          >
            {/* A pair of line sketches in the chapter's ink colour, drawn in as they scroll into view:
                the first larger, the second smaller and a little lower, each drifting at its own pace.
                The pair swaps sides from one moment to the next. */}
            <div className={cn("flex items-start gap-4 sm:gap-8", index % 2 === 1 && "flex-row-reverse")}>
              {moment.sketches.map((sketch, order) => (
                <Drift
                  key={sketch.name}
                  strength={order === 0 ? 70 : 30}
                  className={order === 0 ? "w-[56%] max-w-[400px]" : "mt-12 w-[44%] max-w-[320px] sm:mt-20"}
                >
                  <Sketch name={sketch.name} label={sketch.label} className={cn("aspect-[4/3]", tone.accent)} />
                </Drift>
              ))}
            </div>
            <p className={cn("mt-10 font-serif text-6xl leading-none font-bold lg:hidden", tone.accent)}>{moment.mark}</p>
            {moment.badge ? (
              // A small badge that pops in as the moment reaches the middle of the screen.
              <p
                className={cn(
                  "mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-current px-4 py-1.5 text-xs font-semibold tracking-[0.2em] uppercase transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none lg:mt-10",
                  tone.accent,
                  index === current ? "scale-100 opacity-100" : "motion-safe:scale-90 motion-safe:opacity-0",
                )}
              >
                <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                </svg>
                {moment.badge}
              </p>
            ) : null}
            <h4 className={cn("font-serif text-3xl leading-tight font-bold sm:text-5xl", moment.badge ? "mt-5" : "mt-6 lg:mt-10")}>
              {moment.title}
              {moment.highlight ? " " : null}
              {moment.highlight ? (
                // The name on its own line, larger, in the chapter's accent colour, with an underline
                // that draws in from the left as the moment reaches the middle of the screen.
                // (box-decoration-clone underlines each line on its own when the name wraps on phones.)
                <span className={cn("mt-2 block text-[1.3em] leading-[1.15]", tone.accent)}>
                  <span
                    className={cn(
                      "box-decoration-clone bg-[linear-gradient(currentColor,currentColor)] bg-bottom-left bg-no-repeat pb-1 transition-[background-size] delay-300 duration-1000 ease-out motion-reduce:transition-none",
                      index === current ? "bg-[length:100%_3px]" : "bg-[length:0%_3px] motion-reduce:bg-[length:100%_3px]",
                    )}
                  >
                    {moment.highlight}
                  </span>
                </span>
              ) : null}
            </h4>
            <p className={cn("mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl", tone.muted)}>{moment.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Moves its contents up a little faster than the page as it scrolls past (a gentle drift). */
function Drift({ strength, className, children }: { strength: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.bottom < -200 || rect.top > vh + 200) return;
    const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh; // about -0.5 to 0.5 across the screen
    el.style.transform = `translate3d(0, ${(-progress * strength).toFixed(1)}px, 0)`;
  }, [strength]);
  useScrollFrame(update);
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}

function Closing({ closing }: { closing: Story["closing"] }) {
  return (
    <div className="flex flex-col items-center gap-5 px-6 pt-16 pb-24 text-center sm:pb-32">
      <BrandMark spinning className="size-24" />
      <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">{closing.eyebrow}</p>
      <p className="font-serif text-[clamp(3rem,8vw,7rem)] leading-none font-bold text-cream">{closing.title}</p>
      <p className="max-w-xl text-lg leading-relaxed text-cream/85">{closing.text}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {closing.links.map((link, index) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "inline-flex min-h-11 items-center px-6 font-semibold tracking-[0.05em] transition-colors",
              index === 0 ? "bg-gold text-ground hover:bg-cream" : "border border-gold text-gold hover:bg-gold hover:text-ground",
            )}
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
