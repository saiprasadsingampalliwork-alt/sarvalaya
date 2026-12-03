import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 rounded-[4px] border border-line bg-card p-5 text-ink", className)}
      {...props}
    />
  );
}
