import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { Icon } from "../icons";
import { EmptyState, PageTitle, inputClass, outlineButtonClass, primaryButtonClass } from "../ui";
import { RemoveSubscriber } from "./remove-button";

export const metadata: Metadata = { title: "Subscribers" };

type SearchParams = Promise<{ q?: string }>;

export default function SubscribersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="Subscribers"
        text="People who signed up for “Receive Daily Blessings” on the home page. Download the list to send a festival email from Mailchimp, Brevo or Gmail."
        actions={
          // A plain link: the browser downloads the file.
          <a href="/admin/subscribers.csv" className={primaryButtonClass} download>
            <Icon name="download" className="mr-1.5 size-4" />
            Download CSV
          </a>
        }
      />
      <Suspense fallback={<LogoLoader label="Loading subscribers" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: SearchParams }) {
  await requireSection("subscribers");
  const q = ((await searchParams).q ?? "").trim().toLowerCase();
  const [total, subscribers] = await Promise.all([
    prisma.newsletterSubscriber.count(),
    prisma.newsletterSubscriber.findMany({ where: q ? { email: { contains: q, mode: "insensitive" } } : {}, orderBy: { email: "asc" }, take: 500 }),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="font-serif text-2xl text-cream">
          <span className="font-bold text-gold tabular-nums">{total}</span> subscriber{total === 1 ? "" : "s"}
        </p>
        <form className="flex gap-2" role="search">
          <label htmlFor="subscriber-q" className="sr-only">
            Search emails
          </label>
          <input id="subscriber-q" name="q" defaultValue={q} placeholder="Search emails" className={inputClass} />
          <button type="submit" className={outlineButtonClass}>
            Search
          </button>
        </form>
      </div>
      {subscribers.length === 0 ? (
        <EmptyState>{total === 0 ? "No subscribers yet." : "No email matches that search."}</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {subscribers.map((subscriber) => (
            <li key={subscriber.id} className="flex items-center justify-between gap-3 rounded-[4px] border border-line bg-band/60 px-3 py-1.5">
              <a href={`mailto:${subscriber.email}`} className="truncate text-sm text-cream hover:text-gold">
                {subscriber.email}
              </a>
              <RemoveSubscriber id={subscriber.id} email={subscriber.email} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
