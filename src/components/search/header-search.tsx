"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { SearchSuggestions } from "@/app/api/search/route";
import { SearchIcon } from "@/components/search/search-form";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";

const popular = ["Ganesha", "Lakshmi", "Brass diyas", "Pooja thali", "Rudraksha", "Hanuman"];
const RECENT_KEY = "sarvalaya-recent-searches";

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((item) => typeof item === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  try {
    const next = [query, ...readRecent().filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or storage turned off: recent searches are only a convenience.
  }
}

type Option = { key: string; href: string; query?: string };

/**
 * The search button in the header. It opens a panel from the top of the screen with a search
 * box: before typing it offers recent and popular searches; while typing it shows matching
 * pieces and categories (arrow keys move through them, Enter opens one), and Enter on the box
 * itself opens the full results page. "/" or Ctrl/⌘ K opens it from anywhere.
 */
export function HeaderSearch() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchSuggestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const listId = useId();

  const show = () => {
    setRecent(readRecent());
    setOpen(true);
    dialogRef.current?.showModal();
    requestAnimationFrame(() => inputRef.current?.select());
  };
  const close = () => dialogRef.current?.close();

  // "/" or Ctrl/⌘ K opens search, unless the customer is typing in a field.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, select, [contenteditable='true']");
      if ((event.key === "/" && !typing) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        if (!dialogRef.current?.open) show();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Fetch suggestions a moment after typing stops; a newer query cancels the older request.
  const trimmed = query.trim();
  useEffect(() => {
    if (trimmed.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        if (response.ok) {
          setResults((await response.json()) as SearchSuggestions);
          setActive(-1);
        }
      } catch {
        // Aborted by a newer query, or offline: keep what is shown.
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 140);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  const shown = trimmed.length >= 2 && results?.query === trimmed ? results : null;

  // Every row the arrow keys can reach, in screen order.
  const options: Option[] = shown
    ? [
        ...shown.products.map((product) => ({ key: `p-${product.slug}`, href: `/product/${product.slug}` })),
        ...shown.categories.map((category) => ({ key: `c-${category.href}`, href: category.href })),
        { key: "all", href: `/search?q=${encodeURIComponent(trimmed)}`, query: trimmed },
      ]
    : trimmed.length < 2
      ? [...recent, ...popular.filter((term) => !recent.some((item) => item.toLowerCase() === term.toLowerCase()))].map((term) => ({
          key: `t-${term}`,
          href: `/search?q=${encodeURIComponent(term)}`,
          query: term,
        }))
      : [];

  const go = (option: Option) => {
    if (option.query) saveRecent(option.query);
    else if (trimmed) saveRecent(trimmed);
    close();
    router.push(option.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      // Cycle through the rows and back to the box itself (-1).
      const slots = options.length + 1;
      setActive((current) => ((((current + 1 + step) % slots) + slots) % slots) - 1);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (active >= 0 && options[active]) go(options[active]);
      else if (trimmed) go({ key: "all", href: `/search?q=${encodeURIComponent(trimmed)}`, query: trimmed });
    }
  };

  // Keep the active index in range (-1 means the box itself).
  const activeIndex = active >= options.length ? -1 : active;
  const optionId = (index: number) => `${listId}-${index}`;
  let index = 0;
  const nextIndex = () => index++;

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex size-11 items-center justify-center text-gold hover:text-cream"
        aria-label="Search the shop"
        aria-haspopup="dialog"
        aria-keyshortcuts="/ Control+K Meta+K"
      >
        <SearchIcon className="size-[22px]" />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Search the shop"
        onClose={() => {
          setOpen(false);
          setActive(-1);
        }}
        onClick={(event) => {
          // A click on the dimmed backdrop (the dialog element itself) closes it.
          if (event.target === dialogRef.current) close();
        }}
        className="search-dialog m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 text-cream backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
      >
        {open ? (
          <div className="search-panel border-b border-line bg-ground shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)]">
            <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-6 sm:px-6 sm:pt-6">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-gold" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Search for Ganesha, diyas, malas…"
                    maxLength={80}
                    autoComplete="off"
                    enterKeyHint="search"
                    role="combobox"
                    aria-label="Search the shop"
                    aria-expanded={options.length > 0}
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
                    className="h-13 w-full rounded-[2px] border border-gold/60 bg-band pr-4 pl-12 text-lg text-cream placeholder:text-cream/50 focus:border-gold focus:outline-none"
                  />
                  {loading ? <span className="search-spinner absolute top-1/2 right-4 size-4 -translate-y-1/2 rounded-full border-2 border-gold/30 border-t-gold" aria-hidden="true" /> : null}
                </div>
                <button type="button" onClick={close} className="min-h-11 px-3 text-sm text-cream/80 hover:text-gold">
                  Close
                </button>
              </div>

              <div id={listId} role="listbox" aria-label="Suggestions" className="mt-5 max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain">
                {trimmed.length < 2 ? (
                  <TermGroups recent={recent} activeIndex={activeIndex} optionId={optionId} nextIndex={nextIndex} onPick={go} />
                ) : shown ? (
                  <>
                    {shown.products.length > 0 ? (
                      <div role="group" aria-label="Pieces">
                        <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-gold uppercase" aria-hidden="true">
                          Pieces
                        </p>
                        {shown.products.map((product) => {
                          const i = nextIndex();
                          return (
                            <Link
                              key={product.slug}
                              id={optionId(i)}
                              role="option"
                              aria-selected={activeIndex === i}
                              href={`/product/${product.slug}`}
                              onClick={(event) => {
                                event.preventDefault();
                                go(options[i]);
                              }}
                              onMouseMove={() => setActive(i)}
                              className={cn("flex items-center gap-4 rounded-[2px] px-2 py-2", activeIndex === i && "bg-band")}
                            >
                              <span className="relative block size-14 shrink-0 overflow-hidden rounded-[2px] bg-card">
                                {product.image ? <Image src={product.image.url} alt="" fill sizes="56px" className="object-cover" /> : null}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-serif text-xl leading-tight font-bold text-cream">
                                  <Highlight text={product.name} query={trimmed} />
                                </span>
                                <span className="block text-sm text-cream/65">{product.categoryName}</span>
                              </span>
                              <span className="shrink-0 text-right">
                                <span className="block font-serif text-lg text-gold tabular-nums">{formatINR(product.pricePaise)}</span>
                                {product.soldOut ? <span className="block text-xs text-cream/60">Sold out</span> : null}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    ) : null}

                    {shown.categories.length > 0 ? (
                      <div role="group" aria-label="Categories" className="mt-4">
                        <p className="mb-2 text-xs font-semibold tracking-[0.2em] text-gold uppercase" aria-hidden="true">
                          Categories
                        </p>
                        {shown.categories.map((category) => {
                          const i = nextIndex();
                          return (
                            <Link
                              key={category.href}
                              id={optionId(i)}
                              role="option"
                              aria-selected={activeIndex === i}
                              href={category.href}
                              onClick={(event) => {
                                event.preventDefault();
                                go(options[i]);
                              }}
                              onMouseMove={() => setActive(i)}
                              className={cn("flex min-h-11 items-center gap-3 rounded-[2px] px-2 text-cream", activeIndex === i && "bg-band")}
                            >
                              <span aria-hidden="true" className="text-gold">
                                ›
                              </span>
                              {category.name}
                            </Link>
                          );
                        })}
                      </div>
                    ) : null}

                    {shown.products.length === 0 && shown.categories.length === 0 ? (
                      <p className="px-2 py-3 text-cream/80" role="status">
                        Nothing found for “{trimmed}”. Try a deity’s name, or another spelling.
                      </p>
                    ) : null}

                    {(() => {
                      const i = nextIndex();
                      return (
                        <Link
                          id={optionId(i)}
                          role="option"
                          aria-selected={activeIndex === i}
                          href={`/search?q=${encodeURIComponent(trimmed)}`}
                          onClick={(event) => {
                            event.preventDefault();
                            go(options[i]);
                          }}
                          onMouseMove={() => setActive(i)}
                          className={cn(
                            "mt-4 flex min-h-12 items-center justify-between gap-3 rounded-[2px] border border-line px-4 text-gold",
                            activeIndex === i && "border-gold bg-band",
                          )}
                        >
                          <span>
                            {shown.total > shown.products.length ? `See all ${shown.total} results` : "See results"} for “{trimmed}”
                          </span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      );
                    })()}
                  </>
                ) : (
                  <p className="px-2 py-3 text-cream/70">Searching…</p>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

function TermGroups({
  recent,
  activeIndex,
  optionId,
  nextIndex,
  onPick,
}: {
  recent: string[];
  activeIndex: number;
  optionId: (index: number) => string;
  nextIndex: () => number;
  onPick: (option: Option) => void;
}) {
  const others = popular.filter((term) => !recent.some((item) => item.toLowerCase() === term.toLowerCase()));
  const group = (title: string, terms: string[]) =>
    terms.length > 0 ? (
      <div role="group" aria-label={title} className="mb-5">
        <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-gold uppercase" aria-hidden="true">
          {title}
        </p>
        <div className="flex flex-wrap gap-2">
          {terms.map((term) => {
            const i = nextIndex();
            const href = `/search?q=${encodeURIComponent(term)}`;
            return (
              <Link
                key={term}
                id={optionId(i)}
                role="option"
                aria-selected={activeIndex === i}
                href={href}
                onClick={(event) => {
                  event.preventDefault();
                  onPick({ key: `t-${term}`, href, query: term });
                }}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border border-line px-4 text-cream hover:border-gold hover:text-gold",
                  activeIndex === i && "border-gold text-gold",
                )}
              >
                {term}
              </Link>
            );
          })}
        </div>
      </div>
    ) : null;

  return (
    <>
      {group("Recent searches", recent)}
      {group("Popular searches", others)}
    </>
  );
}

/** The product name with the typed words in gold. */
function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length >= 2)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (terms.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${terms.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent text-gold">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
