import { Suspense } from "react";
import { addressLines, getSettings } from "@/lib/settings";
import { withSize } from "@/lib/variants";
import { redirect } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCartLines } from "@/lib/cart";
import { getCustomer } from "@/lib/account/session";
import { CheckoutForm, type SummaryLine } from "./checkout-form";

export const metadata = {
  title: "Order request",
};

export default function CheckoutPage() {
  return (
    <Container className="py-10 sm:py-16">
      <SectionHeading as="h1" align="left" title="Order request" subtitle="Delivered to you or picked up from our store. We call you to confirm before anything is packed." />
      <Suspense fallback={<LogoLoader label="Loading your order" />}>
        <CheckoutContents />
      </Suspense>
    </Container>
  );
}

async function CheckoutContents() {
  const lines = await getCartLines();
  if (lines.length === 0) redirect("/cart");

  const summary: SummaryLine[] = lines.map((line) => ({
    id: line.id,
    name: withSize(line.product.name, line.size),
    quantity: line.quantity,
    totalPaise: line.unitPricePaise * line.quantity,
    image: line.image ? { url: line.image.url } : null,
  }));
  const subtotal = summary.reduce((sum, line) => sum + line.totalPaise, 0);

  const [{ store, business }, customer] = await Promise.all([getSettings(), getCustomer()]);
  const place = addressLines(store);
  return (
    <CheckoutForm
      customer={customer ? { name: customer.name, phone: customer.phone, email: customer.email } : null}
      lines={summary}
      subtotal={subtotal}
      shop={{ freeShippingPaise: business.freeShippingThresholdPaise, city: store.city, hours: store.hours, addressLines: place, mapsQuery: ["Sarvalaya", ...store.addressLines, store.city, store.pincode].join(", ") }}
    />
  );
}
