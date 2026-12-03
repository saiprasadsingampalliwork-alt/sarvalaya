import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/cn";

// Shared look for menu-style links: the header's Shop/Festivals panels and the shop filters.
// Class names are written out in full so Tailwind generates them.

type LinkProps = Omit<ComponentPropsWithoutRef<typeof Link>, "className" | "children">;

/**
 * A plain text link that turns gold, grows a little and gets a short gold line on hover or
 * keyboard focus. `selected` keeps that look on, for the current filter.
 */
export function MenuItemLink({
  selected = false,
  className,
  children,
  ...rest
}: LinkProps & { selected?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group/item flex min-h-11 items-center text-[15px] transition-colors duration-200 hover:text-gold focus-visible:text-gold",
        selected ? "font-semibold text-gold" : "text-cream",
        className,
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "h-px shrink-0 bg-gold transition-all duration-200",
          selected ? "mr-2 w-3" : "w-0 group-hover/item:mr-2 group-hover/item:w-3 group-focus-visible/item:mr-2 group-focus-visible/item:w-3",
        )}
      />
      <span className="inline-block origin-left transition-transform duration-200 motion-safe:group-hover/item:scale-110 motion-safe:group-focus-visible/item:scale-110">
        {children}
      </span>
    </Link>
  );
}

/** A category icon in a small gold-outlined circle that fills gold when its `group/heading` parent is hovered. */
export function IconBadge({ slug }: { slug: string }) {
  return (
    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-gold/60 bg-ground text-gold transition-colors duration-200 group-hover/heading:bg-gold group-hover/heading:text-ground group-focus-visible/heading:bg-gold group-focus-visible/heading:text-ground">
      <LineIcon slug={slug} className="size-[18px]" />
    </span>
  );
}

/** Serif gold heading text that grows a little when its `group/heading` parent is hovered. */
export function HeadingText({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block origin-left transition-transform duration-200 motion-safe:group-hover/heading:scale-105 motion-safe:group-focus-visible/heading:scale-105">
      {children}
    </span>
  );
}

/** A gold call-to-action link whose arrow slides right on hover. */
export function CtaLink({
  arrow = "→",
  className,
  children,
  ...rest
}: LinkProps & { arrow?: "→" | "←"; className?: string; children: ReactNode }) {
  const arrowSpan = (
    <span
      aria-hidden="true"
      className={cn(
        "transition-transform duration-200",
        arrow === "→"
          ? "motion-safe:group-hover/cta:translate-x-1.5 motion-safe:group-focus-visible/cta:translate-x-1.5"
          : "motion-safe:group-hover/cta:-translate-x-1.5 motion-safe:group-focus-visible/cta:-translate-x-1.5",
      )}
    >
      {arrow}
    </span>
  );

  return (
    <Link className={cn("group/cta inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-gold", className)} {...rest}>
      {arrow === "←" ? arrowSpan : null}
      {children}
      {arrow === "→" ? arrowSpan : null}
    </Link>
  );
}
