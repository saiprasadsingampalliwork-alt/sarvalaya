"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath, mainNav } from "@/config/nav";
import { cn } from "@/lib/cn";

export function NavLinks({
  orientation = "row",
  onNavigate,
  only,
}: {
  orientation?: "row" | "column";
  onNavigate?: () => void;
  /** Show just these hrefs, in mainNav order. */
  only?: string[];
}) {
  const pathname = usePathname();

  return (
    <ul className={cn("flex", orientation === "column" ? "flex-col" : "flex-wrap items-center gap-x-4 xl:gap-x-7")}>
      {mainNav.filter((item) => !only || only.includes(item.href)).map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "inline-flex min-h-11 items-center text-[15px] tracking-[0.04em] xl:tracking-[0.06em]",
                orientation === "column" && "w-full",
                active ? "text-gold" : "text-cream hover:text-gold",
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
