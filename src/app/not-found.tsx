import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";
import { StoreChrome } from "@/components/store-chrome";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StoreChrome>
      <NotFoundView title="We couldn’t find that page" text="The link may be old or mistyped. Search for what you are looking for, or browse the shop." />
    </StoreChrome>
  );
}
