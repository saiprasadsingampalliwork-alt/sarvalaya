"use client";

import { Fragment, useCallback, useRef } from "react";
import { useScrollFrame } from "@/components/motion/use-in-view";

type Voice = { readonly quote: string; readonly name: string; readonly role: string };

/**
 * The family's own words, one voice after another.
 *
 * Each quote starts faint and its words brighten to full ink, one after another, as the quote
 * scrolls up through the screen, so it reads as if it is being spoken. Once the whole quote is
 * lit, the person's name writes itself in underneath like a signature (Cormorant italic with a
 * drawn underline) and their role fades in. The page scrolls normally; nothing is pinned.
 * Without scripts or with reduced motion everything is simply shown (see .voice-* in globals.css).
 */
export function Voices({ voices }: { voices: readonly Voice[] }) {
  return (
    <ol className="flex flex-col gap-24 sm:gap-32">
      {voices.map((voice) => (
        <li key={voice.name}>
          <VoiceQuote voice={voice} />
        </li>
      ))}
    </ol>
  );
}

function VoiceQuote({ voice }: { voice: Voice }) {
  const ref = useRef<HTMLElement>(null);
  const lit = useRef(-1);
  const words = voice.quote.split(/\s+/).filter(Boolean);

  const update = useCallback(() => {
    const figure = ref.current;
    if (!figure) return;
    const quote = figure.querySelector("blockquote");
    if (!quote) return;
    const rect = quote.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the quote's top is 85% down the screen, 1 when its bottom reaches the middle.
    const progress = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (rect.height + vh * 0.35)));
    const count = Math.round(progress * words.length);
    if (count === lit.current) return;
    lit.current = count;
    quote.querySelectorAll<HTMLElement>(".voice-word").forEach((word, index) => {
      if (index < count) word.dataset.lit = "true";
      else delete word.dataset.lit;
    });
    // The signature writes itself in once every word is lit (and stays written).
    if (count >= words.length) figure.dataset.signed = "true";
  }, [words.length]);

  useScrollFrame(update);

  return (
    <figure ref={ref} className="voice">
      <span aria-hidden="true" className="block font-serif text-7xl leading-none text-price sm:text-8xl">
        “
      </span>
      <blockquote className="voice-quote mt-2 font-serif text-[clamp(1.75rem,3.2vw,3rem)] leading-[1.3] font-medium text-ink">
        {words.map((word, index) => (
          // The space sits outside the word, so the words wrap and space normally.
          <Fragment key={`${word}-${index}`}>
            <span className="voice-word">{word}</span>
            {index < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </blockquote>
      <figcaption className="mt-10 flex flex-col items-start">
        {/* The name, written in like a signature, with a hand-drawn underline. */}
        <span className="voice-signature relative inline-block font-serif text-4xl text-price italic sm:text-5xl">
          {voice.name}
          <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-3 left-0 h-4 w-full text-price/70" fill="none">
            <path className="voice-swash" d="M2 14 C 60 4, 120 18, 180 9 S 270 6, 298 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" pathLength="1" />
          </svg>
        </span>
        <span className="voice-role mt-6 text-sm font-semibold tracking-[0.15em] text-ink/70 uppercase">{voice.role}</span>
      </figcaption>
    </figure>
  );
}
