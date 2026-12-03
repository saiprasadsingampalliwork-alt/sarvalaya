import Link from "next/link";

type Deity = { mark: string; name: string; href: string };

/**
 * Shop by deity as one strip of circles that slowly slides sideways and pauses on hover.
 * The list is drawn twice so the loop is seamless; the copy is hidden from screen readers and
 * the keyboard, so each deity is announced and tabbed to once.
 */
export function DeityStrip({ deities }: { deities: readonly Deity[] }) {
  const list = (copy: boolean) => (
    <ul className="flex shrink-0 gap-10 pr-10 sm:gap-14 sm:pr-14" aria-hidden={copy || undefined}>
      {deities.map((deity) => (
        <li key={deity.name}>
          <Link
            href={deity.href}
            tabIndex={copy ? -1 : undefined}
            className="group/deity flex flex-col items-center gap-3 text-center font-serif text-2xl font-semibold text-cream hover:text-gold"
          >
            <span className="flex size-24 items-center justify-center rounded-full border border-gold bg-ground font-serif text-4xl text-gold transition-transform duration-300 motion-safe:group-hover/deity:-translate-y-1.5 motion-safe:group-hover/deity:scale-105">
              {deity.mark}
            </span>
            {deity.name}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="marquee py-2">
      <div className="marquee-track">
        {list(false)}
        {list(true)}
      </div>
    </div>
  );
}
