import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCartLines } from "@/lib/cart";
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
    name: line.product.name,
    quantity: line.quantity,
    totalPaise: line.product.pricePaise * line.quantity,
    image: line.product.images[0] ? { url: line.product.images[0].url } : null,
  }));
  const subtotal = summary.reduce((sum, line) => sum + line.totalPaise, 0);

  return <CheckoutForm lines={summary} subtotal={subtotal} />;
}
