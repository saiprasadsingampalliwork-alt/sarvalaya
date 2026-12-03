import Link from "next/link";
import { shopHref, type ShopFilters } from "@/lib/shop-params";
import { cn } from "@/lib/cn";

export function Pagination({ filters, page, pageCount }: { filters: ShopFilters; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;

  const currentFilters = { ...filters, page };

  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center gap-2">
      {page > 1 ? (
        <Link href={shopHref(currentFilters, { page: page - 1 })} className="inline-flex min-h-11 items-center px-3 text-cream hover:text-gold">
          Previous
        </Link>
      ) : (
        <span className="inline-flex min-h-11 items-center px-3 text-line">Previous</span>
      )}
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => {
        const current = pageNumber === page;
        const className = cn(
          "inline-flex size-11 items-center justify-center",
          current ? "bg-gold font-semibold text-ground" : "text-cream hover:text-gold",
        );
        if (current) {
          return (
            <span key={pageNumber} aria-current="page" className={className}>
              {pageNumber}
            </span>
          );
        }
        return (
          <Link key={pageNumber} href={shopHref(currentFilters, { page: pageNumber })} className={className}>
            {pageNumber}
          </Link>
        );
      })}
      {page < pageCount ? (
        <Link href={shopHref(currentFilters, { page: page + 1 })} className="inline-flex min-h-11 items-center px-3 text-cream hover:text-gold">
          Next
        </Link>
      ) : (
        <span className="inline-flex min-h-11 items-center px-3 text-line">Next</span>
      )}
    </nav>
  );
}
