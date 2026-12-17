import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { listCustomers } from "@/lib/admin/customers";
import { formatDate, telHref, whatsappHref } from "@/lib/admin/orders";
import { requireSection } from "@/lib/admin/session";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format-inr";
import { EmptyState, PageTitle, inputClass, outlineButtonClass } from "../ui";

export const metadata: Metadata = { title: "Customers" };

type SearchParams = Promise<{ q?: string; sort?: string }>;

const sorts = [
  { key: "recent", label: "Latest order" },
  { key: "spent", label: "Spent most" },
  { key: "orders", label: "Most orders" },
] as const;

export default function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Customers" text="Everyone who has ordered, grouped by mobile number. Spent leaves out cancelled orders." />
      <Suspense fallback={<LogoLoader label="Loading customers" />}>
        <CustomerList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CustomerList({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("customers");
  const params = await searchParams;
  const q = (params.q ?? "").trim().toLowerCase();
  const sort = sorts.find((option) => option.key === params.sort)?.key ?? "recent";
  const all = await listCustomers();
  const repeat = all.filter((customer) => customer.orders > 1).length;
  const spent = all.reduce((sum, customer) => sum + customer.spentPaise, 0);

  const qDigits = q.replace(/\D/g, "");
  const shown = all
    .filter((customer) => !q || customer.name.toLowerCase().includes(q) || (customer.email ?? "").toLowerCase().includes(q) || (qDigits.length >= 3 && customer.phone.includes(qDigits)))
    .sort((a, b) => (sort === "spent" ? b.spentPaise - a.spentPaise : sort === "orders" ? b.orders - a.orders : b.lastOrderAt.getTime() - a.lastOrderAt.getTime()));

  return (
    <>
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Customers", value: String(all.length) },
          { label: "Came back for more", value: all.length ? `${repeat} (${Math.round((repeat / all.length) * 100)}%)` : "0" },
          { label: "Average spent", value: all.length ? formatINR(Math.round(spent / all.length)) : formatINR(0) },
        ].map((tile) => (
          <div key={tile.label} className="rounded-[6px] border border-line bg-band/60 p-3 sm:p-4">
            <dt className="text-[0.7rem] leading-snug tracking-[0.1em] text-cream/60 uppercase sm:text-xs sm:tracking-[0.15em]">{tile.label}</dt>
            <dd className="mt-1 font-serif text-xl font-bold text-cream tabular-nums sm:text-3xl">{tile.value}</dd>
          </div>
        ))}
      </dl>
      <form className="flex flex-wrap items-end gap-3" role="search">
        <label className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-sm text-cream/80">
          Search
          <input name="q" defaultValue={params.q ?? ""} placeholder="Name, mobile or email" className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-cream/80">
          Sort by
          <select name="sort" defaultValue={sort} className={cn(inputClass, "w-auto")}>
            {sorts.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={outlineButtonClass}>
          Show
        </button>
      </form>
      {shown.length === 0 ? (
        <EmptyState>{all.length === 0 ? "No customers yet. They appear here after their first order." : "Nobody matches that search."}</EmptyState>
      ) : (
        <>
        {/* Phones: one card per customer. Wider screens: the table. */}
        <ul className="flex flex-col gap-2.5 md:hidden">
          {shown.map((customer) => (
            <li key={customer.phone} className="rounded-[4px] border border-line bg-band/50 p-3">
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <Link href={`/admin/customers/${customer.phone}`} className="block truncate font-semibold text-cream hover:text-gold">
                    {customer.name}
                  </Link>
                  <span className="block text-xs text-cream/60">{customer.phone}</span>
                  {customer.email ? <span className="block truncate text-xs text-cream/60">{customer.email}</span> : null}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold text-cream tabular-nums">{formatINR(customer.spentPaise)}</span>
                  <span className="block text-xs text-cream/60 tabular-nums">
                    {customer.orders} order{customer.orders === 1 ? "" : "s"}
                    {customer.orders > 1 ? <span className="ml-1.5 rounded-full bg-gold/15 px-1.5 text-[0.65rem] text-gold">repeat</span> : null}
                  </span>
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-line/60 pt-2 text-xs">
                <span className="text-cream/70">
                  {customer.city ?? "Pickup"} · {formatDate(customer.lastOrderAt)}
                </span>
                <span className="flex gap-4">
                  <a href={telHref(customer.phone)} className="inline-flex min-h-9 items-center text-gold underline underline-offset-4">
                    Call
                  </a>
                  <a href={whatsappHref(customer.phone, `Namaste ${customer.name.split(" ")[0]}, this is Sarvalaya.`)} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center text-gold underline underline-offset-4">
                    WhatsApp
                  </a>
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-[6px] border border-line md:block">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-band/80 text-xs tracking-[0.12em] text-cream/60 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 text-right font-semibold">Orders</th>
                <th className="px-4 py-3 text-right font-semibold">Spent</th>
                <th className="px-4 py-3 font-semibold">Latest order</th>
                <th className="px-4 py-3 font-semibold">
                  <span className="sr-only">Contact</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((customer) => (
                <tr key={customer.phone} className="hover:bg-band/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/customers/${customer.phone}`} className="font-semibold text-cream hover:text-gold">
                      {customer.name}
                    </Link>
                    <span className="block text-xs text-cream/60">
                      {customer.phone}
                      {customer.email ? ` · ${customer.email}` : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-cream/80">{customer.city ?? "Pickup"}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {customer.orders}
                    {customer.orders > 1 ? <span className="ml-1.5 rounded-full bg-gold/15 px-1.5 text-[0.65rem] text-gold">repeat</span> : null}
                  </td>
                  <td className="px-4 py-3 text-right text-cream tabular-nums">{formatINR(customer.spentPaise)}</td>
                  <td className="px-4 py-3 text-cream/80">{formatDate(customer.lastOrderAt)}</td>
                  <td className="px-4 py-3">
                    <span className="flex justify-end gap-3 text-xs">
                      <a href={telHref(customer.phone)} className="text-gold underline underline-offset-4">
                        Call
                      </a>
                      <a href={whatsappHref(customer.phone, `Namaste ${customer.name.split(" ")[0]}, this is Sarvalaya.`)} target="_blank" rel="noreferrer" className="text-gold underline underline-offset-4">
                        WhatsApp
                      </a>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </>
  );
}
