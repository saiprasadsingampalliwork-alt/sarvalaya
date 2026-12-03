import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Gold line icons used across the site, drawn in the current text colour: main categories
 * (keyed by category slug), shop filter sections and product information.
 * A key without its own icon (for example a category added later) gets the lotus.
 */
const icons: Record<string, ReactNode> = {
  // A murti seated in meditation on a pedestal.
  "god-idols": (
    <>
      <circle cx="12" cy="5.5" r="2" />
      <path d="M9 14v-1.5c0-2.4 1.2-4 3-4s3 1.6 3 4V14" />
      <path d="M5.5 17.5c0-2.2 2.9-3.8 6.5-3.8s6.5 1.6 6.5 3.8Z" />
      <path d="M7 17.5 6.5 20.5h11l-.5-3" />
    </>
  ),
  // A lit diya.
  "pooja-essentials": (
    <>
      <path d="M12 3.5c1.7 2.1 2.4 3.6 2.4 4.9a2.4 2.4 0 0 1-4.8 0c0-1.3.7-2.8 2.4-4.9Z" />
      <path d="M3.5 12.5h17c-.7 3.5-4 6-8.5 6s-7.8-2.5-8.5-6Z" />
      <path d="M10 18.5 9 21h6l-1-2.5" />
    </>
  ),
  // A mala of beads with a tassel.
  "jap-mala-rudraksha": (
    <>
      {beadPositions().map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.25" />
      ))}
      <circle cx="12" cy="16.6" r="1.4" />
      <path d="M12 18v1.5M10.5 21.5 12 19.5l1.5 2" />
    </>
  ),
  // Shop filter sections.
  // Deity: a lotus, the seat of the deities.
  deity: (
    <>
      <path d="M12 5.5c1.8 2 2.6 4 2.6 6s-1.2 4-2.6 5c-1.4-1-2.6-3-2.6-5s.8-4 2.6-6Z" />
      <path d="M12 16.5c-2.5 0-5-1.6-6.5-4.5 2.6-.4 4.8.4 6.5 2.3 1.7-1.9 3.9-2.7 6.5-2.3-1.5 2.9-4 4.5-6.5 4.5Z" />
      <path d="M5 19.5h14" />
    </>
  ),
  // Material: a cast metal ingot.
  material: (
    <>
      <path d="M7 9h10l3 7H4l3-7Z" />
      <path d="M7 9 9 5.5h6L17 9" />
      <path d="M4 16v2.5h16V16" />
    </>
  ),
  // Size: a ruler.
  size: (
    <>
      <rect x="3" y="8.5" width="18" height="7" rx="1" />
      <path d="M7 8.5v3M10.5 8.5v2M14 8.5v3M17.5 8.5v2" />
    </>
  ),
  // Product information.
  // Description: a written scroll.
  description: (
    <>
      <path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7" />
      <path d="M7 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2Z" />
      <path d="M7 20a2 2 0 0 1-2-2v-1h4v1a2 2 0 0 1-2 2Z" />
      <path d="M9 7v10M12 9h4M12 12h4M12 15h3" />
    </>
  ),
  // Care: a sparkle, for polish and shine.
  care: (
    <>
      <path d="M12 3.5c.6 3.8 1.7 4.9 5.5 5.5-3.8.6-4.9 1.7-5.5 5.5-.6-3.8-1.7-4.9-5.5-5.5 3.8-.6 4.9-1.7 5.5-5.5Z" />
      <path d="M18 14.5c.3 1.8.8 2.3 2.5 2.5-1.7.3-2.2.8-2.5 2.5-.3-1.7-.8-2.2-2.5-2.5 1.7-.2 2.2-.7 2.5-2.5Z" />
      <path d="M6 15.5c.2 1.2.6 1.6 1.8 1.8-1.2.2-1.6.6-1.8 1.8-.2-1.2-.6-1.6-1.8-1.8 1.2-.2 1.6-.6 1.8-1.8Z" />
    </>
  ),
  // Delivery: a truck.
  delivery: (
    <>
      <path d="M3 6.5h11v9H3z" />
      <path d="M14 9.5h3.5l3 3v3H14" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
  // Hand-finished: an open hand.
  handmade: (
    <>
      <path d="M8 12V6.5a1.3 1.3 0 0 1 2.6 0V11" />
      <path d="M10.6 10.5V5a1.3 1.3 0 0 1 2.6 0v5.5" />
      <path d="M13.2 10.5V6a1.3 1.3 0 0 1 2.6 0v5" />
      <path d="M15.8 11V8.5a1.3 1.3 0 0 1 2.6 0V14c0 3.6-2.6 6.5-6.2 6.5-2.4 0-4-1.1-5.3-3.1L5 14.5a1.3 1.3 0 0 1 2.2-1.4L8 14.2" />
    </>
  ),
  // Safely packed: a box.
  package: (
    <>
      <path d="M12 3.5 20 7.5v9L12 20.5 4 16.5v-9Z" />
      <path d="M4 7.5 12 11.5l8-4M12 11.5v9" />
      <path d="M8 5.5l8 4" />
    </>
  ),
  // Secure payments: a shield with a tick.
  secure: (
    <>
      <path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6Z" />
      <path d="m9 12 2.2 2.2L15.5 10" />
    </>
  ),
  // Returns: a circular arrow.
  returns: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
    </>
  ),
  // Checked by hand: a magnifying glass.
  inspect: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
      <path d="m8 10.5 1.8 1.8L13 9" />
    </>
  ),
  // Contact details.
  location: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  phone: (
    <path d="M7.5 3.5h-2a1.5 1.5 0 0 0-1.5 1.6C4.6 13.4 10.6 19.4 18.9 20a1.5 1.5 0 0 0 1.6-1.5v-2l-3.8-1.6-1.9 1.9a11.4 11.4 0 0 1-5.6-5.6l1.9-1.9Z" />
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6Z" />
      <path d="M9.3 9.2c.3 2.4 2.6 4.8 5.3 5.3l1-1.2-1.6-.9-.7.6c-.9-.4-1.6-1.1-2-2l.6-.7-.9-1.6Z" />
    </>
  ),
  // Same price online and in store: a price tag.
  tag: (
    <>
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.2 6.2a1.4 1.4 0 0 1-2 0Z" />
      <circle cx="8" cy="8" r="1.4" />
    </>
  ),
  // A burst of light, for festivals.
  festivals: (
    <>
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M5.6 18.4l2.5-2.5M15.9 8.1l2.5-2.5" />
    </>
  ),
};

const lotus = (
  <>
    <path d="M12 5.5c1.8 2 2.6 4 2.6 6s-1.2 4-2.6 5c-1.4-1-2.6-3-2.6-5s.8-4 2.6-6Z" />
    <path d="M12 16.5c-2.5 0-5-1.6-6.5-4.5 2.6-.4 4.8.4 6.5 2.3 1.7-1.9 3.9-2.7 6.5-2.3-1.5 2.9-4 4.5-6.5 4.5Z" />
    <path d="M5 19.5h14" />
  </>
);

/** Beads around the top of a loop centred at (12, 10), leaving a gap at the bottom for the guru bead. */
function beadPositions() {
  const positions: Array<[number, number]> = [];
  for (let degrees = -50; degrees <= 230; degrees += 35) {
    const radians = (degrees * Math.PI) / 180;
    positions.push([Number((12 + 6 * Math.cos(radians)).toFixed(2)), Number((10 - 6 * Math.sin(radians)).toFixed(2))]);
  }
  return positions;
}

export function LineIcon({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      {icons[slug] ?? lotus}
    </svg>
  );
}
