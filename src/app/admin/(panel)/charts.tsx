import { formatINR } from "@/lib/format-inr";

/** Small charts for the overview, drawn as SVG on the server (no chart library needed). */

export type DayPoint = { date: Date; label: string; valuePaise: number; orders: number };

/** Order value per day, as bars, with the busiest day's value marked on the axis. */
export function DailyBars({ points, caption }: { points: DayPoint[]; caption: string }) {
  const width = 720;
  const height = 220;
  const pad = { top: 16, right: 8, bottom: 28, left: 8 };
  const max = Math.max(...points.map((point) => point.valuePaise), 1);
  const slot = (width - pad.left - pad.right) / points.length;
  const barWidth = Math.max(4, Math.min(28, slot * 0.62));
  const plotHeight = height - pad.top - pad.bottom;
  const labelEvery = points.length > 16 ? Math.ceil(points.length / 8) : 1;

  return (
    <figure>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={caption}>
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={pad.left}
            x2={width - pad.right}
            y1={pad.top + plotHeight * (1 - fraction)}
            y2={pad.top + plotHeight * (1 - fraction)}
            stroke="var(--line)"
            strokeDasharray="3 5"
            strokeWidth="1"
          />
        ))}
        {points.map((point, index) => {
          const barHeight = point.valuePaise > 0 ? Math.max(3, (point.valuePaise / max) * plotHeight) : 0;
          const x = pad.left + slot * index + (slot - barWidth) / 2;
          const today = index === points.length - 1;
          return (
            <g key={point.label + index}>
              <title>{`${point.label}: ${formatINR(point.valuePaise)} from ${point.orders} order${point.orders === 1 ? "" : "s"}`}</title>
              <rect x={pad.left + slot * index} y={pad.top} width={slot} height={plotHeight} fill="transparent" />
              {barHeight > 0 ? (
                <rect x={x} y={pad.top + plotHeight - barHeight} width={barWidth} height={barHeight} rx="2" fill={today ? "var(--saffron)" : "var(--gold)"} opacity={today ? 1 : 0.85} />
              ) : (
                <rect x={x} y={pad.top + plotHeight - 1.5} width={barWidth} height="1.5" fill="var(--line)" />
              )}
              {index % labelEvery === 0 || today ? (
                <text x={x + barWidth / 2} y={height - 8} textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.6">
                  {today ? "Today" : point.label}
                </text>
              ) : null}
            </g>
          );
        })}
        <text x={width - pad.right} y={pad.top - 4} textAnchor="end" fontSize="11" fill="currentColor" opacity="0.6">
          {formatINR(max)}
        </text>
      </svg>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}

/** One bar split into coloured parts, with a legend underneath. */
export function StackedBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (total === 0) return <p className="text-sm text-cream/70">No orders in this period.</p>;

  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-band" aria-hidden="true">
        {parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <span key={part.label} style={{ width: `${(part.value / total) * 100}%`, background: part.color }} />
          ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: part.color }} aria-hidden="true" />
            <span className="flex-1 text-cream/80">{part.label}</span>
            <span className="font-semibold text-cream">{part.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
