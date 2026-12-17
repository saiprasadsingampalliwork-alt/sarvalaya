import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { requireSection } from "@/lib/admin/session";
import { mailConfigured, staffAlertAddresses } from "@/lib/email/mailer";
import { readSettings } from "@/lib/settings";
import { PageTitle, Panel } from "../ui";
import { BusinessRulesForm, StoreDetailsForm } from "./settings-forms";

export const metadata: Metadata = { title: "Store settings" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Store settings" text="Contact details, the store address and the delivery and returns rules the shop shows customers." />
      <Suspense fallback={<LogoLoader label="Loading settings" />}>
        <Forms />
      </Suspense>
    </div>
  );
}

async function Forms() {
  await requireSection("settings");
  const { store, business } = await readSettings();
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Panel title="Store details" className="rounded-[6px]">
        <StoreDetailsForm
          initial={{
            email: store.email ?? "",
            phone: store.phone ?? "",
            whatsapp: store.whatsapp ?? "",
            hours: store.hours ?? "",
            line1: store.addressLines[0] ?? "",
            line2: store.addressLines[1] ?? "",
            city: store.city,
            state: store.state,
            pincode: store.pincode,
            landmark: store.landmark ?? "",
            footerLine: store.footerLine,
          }}
        />
      </Panel>
      <Panel title="Delivery, returns and stock" className="rounded-[6px]">
        <BusinessRulesForm
          codEnabled={business.codEnabled}
          initial={{
            freeShipping: String(business.freeShippingThresholdPaise / 100),
            lowStock: String(business.lowStockThreshold),
            damageHours: String(business.damageClaimWindowHours),
            returnDays: business.returnWindowDays == null ? "" : String(business.returnWindowDays),
            dispatchDays: business.dispatchDays == null ? "" : String(business.dispatchDays),
          }}
        />
      </Panel>
      <Panel title="Emails" className="rounded-[6px] xl:col-span-2">
        <EmailStatus storeEmail={store.email} />
      </Panel>
    </div>
  );
}

/** Whether the shop's emails go out, and where new-order alerts are sent. Set in .env, not here. */
function EmailStatus({ storeEmail }: { storeEmail: string | null }) {
  const alerts = staffAlertAddresses(storeEmail);
  if (!mailConfigured()) {
    return (
      <p className="text-sm leading-relaxed text-cream/80">
        <span className="font-semibold text-saffron">Not set up yet.</span> No emails are sent until the shop&rsquo;s email account (SMTP) details are added to the
        server settings. Orders work as usual; customers just don&rsquo;t get emails.
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2 text-sm leading-relaxed text-cream/80">
      <p>
        <span className="font-semibold text-gold">On.</span> Customers who give an email get one when their order request comes in, when it&rsquo;s confirmed, ready to collect
        or shipped, delivered and if it&rsquo;s cancelled; plus a welcome email when they make an account. Each one sent is noted in the order&rsquo;s history.
      </p>
      <p>
        New-order alerts go to: <span className="text-cream">{alerts.length ? alerts.join(", ") : "nobody (add a store email above)"}</span>
      </p>
    </div>
  );
}
