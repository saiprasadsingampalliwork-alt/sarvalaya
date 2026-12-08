import { Stars } from "@/components/ui/stars";
import { sampleRatingSummary } from "@/content/sample-reviews";
import { cn } from "@/lib/cn";

/** Small stars, average and review count for a product card (sample reviews for now). */
export function CardRating({ slug, className }: { slug: string; className?: string }) {
  const { average, count } = sampleRatingSummary(slug);
  return (
    <p className={cn("flex items-center gap-1.5 text-xs text-ink/70", className)}>
      <Stars rating={average} className="text-price" starClassName="size-3.5" label={`Rated ${average} out of 5 from ${count} reviews`} />
      <span aria-hidden="true" className="font-semibold text-ink tabular-nums">
        {average.toFixed(1)}
      </span>
      <span aria-hidden="true">({count})</span>
    </p>
  );
}
