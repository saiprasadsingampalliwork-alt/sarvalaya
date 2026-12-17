import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { termsIntro, termsSections } from "@/content/policies";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for ordering from Sarvalaya and using our website, with our seller details and grievance officer.",
};

export default async function TermsPage() {
  const { business, store } = await getSettings();
  return <PolicyPage title="Terms of use" intro={termsIntro} sections={termsSections(business, store)} current="/terms" />;
}
