import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { returnsIntro, returnsSections } from "@/content/policies";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Returns & refunds",
  description: "Damaged or wrong items, returns, cancellations and refunds at Sarvalaya.",
};

export default async function ReturnsPage() {
  const { business, store } = await getSettings();
  return <PolicyPage title="Returns & refunds" intro={returnsIntro} sections={returnsSections(business, store)} current="/returns" />;
}
