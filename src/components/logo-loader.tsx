import { BrandMark } from "@/components/brand-mark";
import { cn } from "@/lib/cn";

/** Loading state used while a page or a section's data is on its way. */
export function LogoLoader({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center justify-center gap-5 py-24", className)}>
      {/* Softened so the dark emblem sits quietly on both the maroon and sandalwood backgrounds. */}
      <BrandMark spinning className="size-24 opacity-60 sm:size-28" />
      <p className="text-sm tracking-[0.2em] text-gold/75 uppercase">{label}</p>
    </div>
  );
}
