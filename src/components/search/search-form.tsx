import { cn } from "@/lib/cn";

/**
 * A plain search box that goes to /search?q=… Works without JavaScript, so it is used on the
 * search results page and the "page not found" page. The header has its own live search.
 */
export function SearchForm({ defaultValue, className, id = "search-page-q" }: { defaultValue?: string; className?: string; id?: string }) {
  return (
    <form action="/search" method="get" role="search" className={cn("flex w-full max-w-xl", className)}>
      <label htmlFor={id} className="sr-only">
        Search the shop
      </label>
      <span className="relative flex-1">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-gold" />
        <input
          id={id}
          name="q"
          type="search"
          defaultValue={defaultValue}
          placeholder="Search for Ganesha, diyas, malas…"
          maxLength={80}
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 w-full rounded-l-[2px] border border-r-0 border-line bg-band pr-3 pl-12 text-cream placeholder:text-cream/50 focus:border-gold focus:outline-none"
        />
      </span>
      <button type="submit" className="brand-fill h-12 rounded-r-[2px] border border-saffron bg-saffron px-5 font-semibold tracking-[0.04em] text-on-saffron hover:border-gold hover:bg-gold hover:text-ground">
        Search
      </button>
    </form>
  );
}

export function SearchIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}
