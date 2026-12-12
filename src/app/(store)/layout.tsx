import type { ReactNode } from "react";
import { StoreChrome } from "@/components/store-chrome";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return <StoreChrome>{children}</StoreChrome>;
}
