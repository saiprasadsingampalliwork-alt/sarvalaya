import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

type BandProps = ComponentPropsWithoutRef<"section"> & {
  compact?: boolean;
};

export function Band({ compact = false, className, ...props }: BandProps) {
  return (
    <section
      className={cn("border-y border-line bg-band", compact ? "py-14" : "py-16 sm:py-[88px]", className)}
      {...props}
    />
  );
}
