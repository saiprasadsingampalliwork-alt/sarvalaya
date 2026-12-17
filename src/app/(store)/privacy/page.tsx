import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy-page";
import { privacyIntro, privacySections } from "@/content/policies";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Sarvalaya collects when you order or write to us, why, who it is shared with, and your choices.",
};

export default async function PrivacyPage() {
  const { store } = await getSettings();
  return <PolicyPage title="Privacy policy" intro={privacyIntro} sections={privacySections(store)} current="/privacy" />;
}
