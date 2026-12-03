import type { ReactNode } from "react";
import { Reveal } from "@/components/motion/reveal";
import { RevealWords } from "@/components/motion/reveal-words";
import { cn } from "@/lib/cn";

type SectionHeadingProps = {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  align?: "center" | "left";
  as?: "h1" | "h2";
  id?: string;
  tone?: "on-dark" | "on-light";
  /** Animate in when scrolled into view: the title word by word, the rest fading up. */
  reveal?: boolean;
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  as: Heading = "h2",
  id,
  tone = "on-dark",
  reveal = false,
  className,
}: SectionHeadingProps) {
  const centered = align === "center";
  const titleColor = tone === "on-light" ? "text-ink" : "text-cream";
  const eyebrowColor = tone === "on-light" ? "text-price" : "text-gold";

  const eyebrowNode = eyebrow ? (
    <p className={cn("mb-2.5 text-[13px] tracking-[0.2em] sm:tracking-[0.3em]", eyebrowColor, centered && "text-center")}>{eyebrow}</p>
  ) : null;
  const titleClass = cn("font-serif text-[2rem] leading-tight font-bold sm:text-[2.75rem]", titleColor);
  const subtitleNode = subtitle ? (
    <p className={cn("mt-2.5 max-w-xl text-[17px] leading-relaxed", titleColor, centered && "mx-auto")}>{subtitle}</p>
  ) : null;

  if (reveal) {
    return (
      <div className={cn(centered ? "text-center" : "text-left", className)}>
        {eyebrowNode ? <Reveal>{eyebrowNode}</Reveal> : null}
        <RevealWords as={Heading} id={id} text={title} className={titleClass} />
        {subtitleNode ? <Reveal delay={250}>{subtitleNode}</Reveal> : null}
      </div>
    );
  }

  return (
    <div className={cn(centered ? "text-center" : "text-left", className)}>
      {eyebrowNode}
      <Heading id={id} className={titleClass}>
        {title}
      </Heading>
      {subtitleNode}
    </div>
  );
}
