"use client";

import { Fragment, type ElementType } from "react";
import { useInView } from "@/components/motion/use-in-view";

/**
 * Text whose words slide up into view, one after another, when it scrolls into the page.
 * The words are in the server HTML, and only hidden once the page's script has run
 * (see `.js` in globals.css), so search engines and screen readers always get the text.
 */
export function RevealWords({
  text,
  as: Tag = "p",
  id,
  className,
}: {
  text: string;
  as?: ElementType;
  id?: string;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLElement>();
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <Tag ref={ref} id={id} className={className} data-revealed={inView ? "true" : undefined}>
      {words.map((word, index) => (
        // The space sits outside the word's box: inside it, the inline-flex box would trim it.
        <Fragment key={`${word}-${index}`}>
          <span className="reveal-word">
            <span style={{ "--i": Math.min(index, 40) } as React.CSSProperties}>{word}</span>
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
