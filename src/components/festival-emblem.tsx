import { LineIcon } from "@/components/line-icon";
import { cn } from "@/lib/cn";

/**
 * What a festival shows until it has a photo: a soft gold glow behind the festival burst, inside a
 * thin ring of dots like a rangoli border. It fills its frame, so it works in round and square tiles.
 */
export function FestivalEmblem({ className, boxClassName, iconClassName }: { className?: string; boxClassName?: string; iconClassName?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex items-center justify-center bg-band bg-[radial-gradient(circle_at_50%_45%,color-mix(in_oklab,var(--gold)_28%,transparent),transparent_62%)] text-gold",
        className,
      )}
    >
      {/* Always square, so the ring stays round in a wide tile. */}
      <span className={cn("relative flex aspect-square h-[82%] max-w-[82%] items-center justify-center", boxClassName)}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-gold/45" fill="currentColor">
          {Array.from({ length: 24 }, (_, index) => {
            const angle = (index / 24) * Math.PI * 2;
            return <circle key={index} cx={(50 + 46 * Math.cos(angle)).toFixed(2)} cy={(50 + 46 * Math.sin(angle)).toFixed(2)} r={index % 2 ? 1.1 : 1.8} />;
          })}
        </svg>
        <LineIcon slug="festivals" className={cn("relative size-[46%]", iconClassName)} />
      </span>
    </span>
  );
}
