import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export function Badge({ className, ...props }: ComponentPropsWithoutRef<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center self-start rounded-[2px] bg-price px-2.5 py-1 text-xs font-semibold tracking-[0.1em] text-cream",
        className,
      )}
      {...props}
    />
  );
}
