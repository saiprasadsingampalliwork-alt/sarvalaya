import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { shippingIntro, shippingSections } from "@/content/policies";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Shipping & delivery",
  description: "How Sarvalaya sends orders across India, delivery charges and times, and collecting from our Visakhapatnam store.",
};

export default async function ShippingPage() {
  const { business, store } = await getSettings();
  return <PolicyPage title="Shipping & delivery" intro={shippingIntro} sections={shippingSections(business, store)} current="/shipping" />;
}
