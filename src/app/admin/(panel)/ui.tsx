import type { ReactNode } from "react";
import Link from "next/link";
import type { OrderStatus } from "@/generated/prisma/client";
import { statusLabel, statusTone, type Method } from "@/lib/admin/orders";
import { cn } from "@/lib/cn";

/** Small building blocks shared by the staff panel's pages. */

/**
 * A link into another section, for someone who can use it; for anyone else the same words
 * without the link (and without hover styles), so it doesn't lead to the "no access" page.
 */
export function SectionLink({ show, href, className, children }: { show: boolean; href: string; className?: string; children: ReactNode }) {
  if (show) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }
  return <span className={className?.split(" ").filter((name) => !name.includes("hover:")).join(" ")}>{children}</span>;
}

export const inputClass =
  "min-h-11 w-full rounded-[2px] border border-line bg-band px-3 text-cream placeholder:text-cream/50 focus:border-gold focus:outline-none";

export const primaryButtonClass =
  "brand-fill inline-flex min-h-11 items-center justify-center rounded-[2px] border border-saffron bg-saffron px-5 text-sm font-semibold tracking-[0.04em] text-on-saffron hover:border-gold hover:bg-gold hover:text-ground disabled:cursor-wait disabled:opacity-70";

export const outlineButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[2px] border border-gold px-4 text-sm text-gold hover:bg-gold hover:text-ground disabled:cursor-wait disabled:opacity-70";

export function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-cream">
        {label}
      </label>
      {children}
      {hint ? <p className="text-xs text-cream/65">{hint}</p> : null}
    </div>
  );
}

export function PageTitle({ title, text, actions }: { title: string; text?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-bold text-cream sm:text-4xl">{title}</h1>
        {text ? <p className="mt-1.5 text-sm text-cream/70">{text}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export function Panel({ title, children, className, action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={cn("rounded-[4px] border border-line bg-band/60 p-4 sm:p-5", className)}>
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const toneClass = {
  action: "border-saffron bg-saffron text-on-saffron",
  progress: "border-gold text-gold",
  done: "border-line text-cream/80",
  stopped: "border-line text-cream/55 line-through decoration-1",
} as const;

export function StatusBadge({ status, method, className }: { status: OrderStatus; method?: Method; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", toneClass[statusTone(status)], className)}>
      {statusLabel(status, method)}
    </span>
  );
}

export function MethodTag({ method }: { method: Method }) {
  return <span className="text-xs tracking-[0.12em] text-cream/65 uppercase">{method === "pickup" ? "Store pickup" : "Delivery"}</span>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-[4px] border border-dashed border-line px-5 py-10 text-center text-cream/70">{children}</p>;
}
