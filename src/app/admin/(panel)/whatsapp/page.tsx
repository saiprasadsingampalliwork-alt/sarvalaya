import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { formatDateTime } from "@/lib/admin/orders";
import { formatMobile } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { templateLanguage, whatsappConfigured } from "@/lib/whatsapp/client";
import { isStalled } from "@/lib/whatsapp/announcements";
import { announcementTemplates, orderTemplates, type TemplateSpec } from "@/lib/whatsapp/templates";
import { EmptyState, PageTitle, Panel } from "../ui";
import { AnnounceForm, AnnouncementControls, StopOffersButton } from "./announce-form";

export const metadata: Metadata = { title: "WhatsApp" };

export default function WhatsappPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        title="WhatsApp"
        text="Order updates go to every customer's mobile automatically. Announcements go only to customers who ticked “Send me offers and festival news on WhatsApp”."
      />
      <Suspense fallback={<LogoLoader label="Loading WhatsApp" />}>
        <Content />
      </Suspense>
    </div>
  );
}

const sourceLabel: Record<string, string> = { checkout: "At checkout", register: "When signing up", account: "In their account" };

async function Content() {
  await requireSection("whatsapp");
  const configured = whatsappConfigured();
  const [optedIn, stopped, contacts, announcements] = await Promise.all([
    prisma.whatsappContact.count({ where: { offersOptInAt: { not: null }, stoppedAt: null } }),
    prisma.whatsappContact.count({ where: { stoppedAt: { not: null } } }),
    prisma.whatsappContact.findMany({ where: { offersOptInAt: { not: null }, stoppedAt: null }, orderBy: { offersOptInAt: "desc" }, take: 500 }),
    prisma.whatsappAnnouncement.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="WhatsApp" value={configured ? "Set up" : "Not set up yet"} note={configured ? "Messages are being sent." : "Nothing is sent until the details are added. See “Setting up”."} />
        <Stat label="Agreed to offers" value={String(optedIn)} note="Get announcements." />
        <Stat label="Replied STOP" value={String(stopped)} note="Get no WhatsApp messages at all." />
      </div>

      <Panel title="Send an announcement">
        <AnnounceForm recipients={optedIn} language={templateLanguage()} defaultTemplate={announcementTemplates[0].name} />
      </Panel>

      <Panel title="Announcements sent">
        {announcements.length === 0 ? (
          <EmptyState>None yet.</EmptyState>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {announcements.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3 text-sm">
                <span>
                  <span className="block font-semibold text-cream">{item.template}</span>
                  <span className="block text-cream/65">
                    {formatDateTime(item.createdAt)} · by {item.sentBy}
                  </span>
                  {item.error ? <span className="block text-saffron">WhatsApp said: {item.error}</span> : null}
                </span>
                <span className="text-right text-cream/85 tabular-nums">
                  {item.sent} of {item.recipients} sent · {item.delivered} delivered{item.failed ? ` · ${item.failed} failed` : ""}
                  {item.skipped ? ` · ${item.skipped} left out` : ""}
                  <span className={isStalled(item) ? "block text-saffron" : "block text-cream/60"}>
                    {item.finishedAt ? "Finished" : isStalled(item) ? "Stopped part-way. Continue to send to the rest; nobody gets it twice." : "Sending…"}
                  </span>
                  {item.finishedAt ? null : <AnnouncementControls id={item.id} stalled={isStalled(item)} />}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={`Customers who agreed to offers (${optedIn})`}>
        {contacts.length === 0 ? (
          <EmptyState>Nobody yet. Customers can agree at checkout, when signing up, or in their account.</EmptyState>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {contacts.map((contact) => (
              <li key={contact.phone} className="flex items-center justify-between gap-3 rounded-[4px] border border-line bg-band/60 px-3 py-1.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate text-cream">{contact.name ?? formatMobile(contact.phone)}</span>
                  <span className="block truncate text-xs text-cream/60">
                    {formatMobile(contact.phone)} · {sourceLabel[contact.optInSource ?? ""] ?? "Agreed"}
                  </span>
                </span>
                <StopOffersButton phone={contact.phone} />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Setting up">
        <div className="flex flex-col gap-4 text-sm text-cream/85">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>The family creates a Meta Business account, verifies the business, and adds the shop&rsquo;s WhatsApp number in WhatsApp Manager.</li>
            <li>The developer adds WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN to the website&rsquo;s settings on Vercel.</li>
            <li>In the Meta app, set the webhook to this website&rsquo;s /api/whatsapp with the same verify token, and subscribe to “messages”, “smb_message_echoes” and “smb_app_state_sync”, so replies, STOP and delivery reports reach the shop.</li>
            <li>Create the templates below in WhatsApp Manager, word for word, and wait for Meta to approve them.</li>
          </ol>
          <p>The shop&rsquo;s number can also stay in the WhatsApp Business app on the phone (coexistence). Replies typed there are added to the customer&rsquo;s entry under Messages and mark it handled.</p>
          <p>WhatsApp charges for each message the shop starts. Marketing messages cost more than order updates. Replies from customers appear under Messages.</p>
          <p>“Sent” means WhatsApp accepted the message. “Delivered” and “failed” follow from WhatsApp&rsquo;s reports, usually within minutes; a message that doesn&rsquo;t reach an order&rsquo;s customer is noted in that order&rsquo;s history.</p>
          <p>A long announcement can be cut off part-way by the hosting&rsquo;s time limit. It then shows &ldquo;Stopped part-way&rdquo;: Continue sends only to customers not yet sent to. Anyone it was sending to at that moment is counted as failed rather than sent again, as their message may already have arrived. &ldquo;Left out&rdquo; means they stopped offers after it was queued, or staff stopped it.</p>
        </div>
      </Panel>

      <Panel title="Templates to create in WhatsApp Manager">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[...Object.values(orderTemplates), ...announcementTemplates].map((template) => (
            <TemplateCard key={template.name} template={template} />
          ))}
        </div>
      </Panel>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-[4px] border border-line bg-band/60 p-4">
      <p className="text-xs font-semibold tracking-[0.15em] text-cream/60 uppercase">{label}</p>
      <p className="mt-1 font-serif text-2xl font-bold text-gold">{value}</p>
      <p className="mt-1 text-xs text-cream/65">{note}</p>
    </div>
  );
}

function TemplateCard({ template }: { template: TemplateSpec }) {
  return (
    <div className="flex flex-col gap-2 rounded-[4px] border border-line p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <code className="font-semibold text-gold">{template.name}</code>
        <span className="rounded-full border border-line px-2.5 py-0.5 text-xs text-cream/80">{template.category}</span>
      </div>
      <p className="text-cream/65">{template.purpose}</p>
      {template.header ? <p className="text-cream/85">Header: {template.header}</p> : null}
      <p className="rounded-[2px] bg-band px-3 py-2 whitespace-pre-wrap text-cream select-all">{template.body}</p>
      <p className="text-xs text-cream/60">Sample values: {template.samples.map((sample, index) => `{{${index + 1}}} ${sample}`).join(" · ")}</p>
      {template.buttons ? <p className="text-xs text-cream/60">Buttons: {template.buttons.join(", ")}</p> : null}
    </div>
  );
}
