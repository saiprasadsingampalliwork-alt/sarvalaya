import type { ReactNode } from "react";
import { HeadingText, IconBadge } from "@/components/ui/menu-link";
import { cn } from "@/lib/cn";

/**
 * A section that opens and closes: icon, serif gold heading and an arrow that flips.
 * Used by the shop filters and the product information. Built on <details>, so it works
 * without JavaScript and with the keyboard.
 */
export function CollapsibleSection({
  icon,
  title,
  open = false,
  size = "md",
  className,
  children,
}: {
  /** Line icon key; leave out for a plain text heading. */
  icon?: string;
  title: string;
  open?: boolean;
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
}) {
  return (
    <details className={cn("group/section", className)} open={open || undefined}>
      <summary
        className={cn(
          "group/heading flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-serif font-bold text-gold [&::-webkit-details-marker]:hidden",
          size === "lg" ? "min-h-14 text-2xl" : "text-xl",
        )}
      >
        <span className="flex items-center gap-3">
          {icon ? <IconBadge slug={icon} /> : null}
          <HeadingText>{title}</HeadingText>
        </span>
        <svg viewBox="0 0 24 24" className="size-4 shrink-0 transition-transform group-open/section:rotate-180" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </summary>
      <div className={cn("mt-1", icon && "pl-11")}>{children}</div>
    </details>
  );
}
