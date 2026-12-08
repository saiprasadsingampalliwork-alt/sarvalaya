import { cn } from "@/lib/cn";

const STAR = "M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z";

/**
 * Five stars filled to a rating (partly filled for fractions, e.g. 4.6). The filled row sits on
 * top of an outlined row and is cut to the rating's width. Screen readers hear `label`, or
 * "Rated 4.6 out of 5".
 */
export function Stars({ rating, className, starClassName, label }: { rating: number; className?: string; starClassName?: string; label?: string }) {
  const percent = Math.max(0, Math.min(100, (rating / 5) * 100));
  const row = (filled: boolean) =>
    Array.from({ length: 5 }, (_, index) => (
      <svg key={index} viewBox="0 0 20 20" className={cn("size-4 shrink-0", starClassName)} aria-hidden="true">
        <path d={STAR} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    ));

  return (
    <span role="img" aria-label={label ?? `Rated ${rating} out of 5`} className={cn("relative inline-flex text-gold", className)}>
      <span className="inline-flex gap-0.5 opacity-45">{row(false)}</span>
      <span className="absolute inset-y-0 left-0 inline-flex gap-0.5 overflow-hidden" style={{ width: `${percent}%` }}>
        {row(true)}
      </span>
    </span>
  );
}
