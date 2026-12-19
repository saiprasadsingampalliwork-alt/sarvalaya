import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Mukta } from "next/font/google";
import Script from "next/script";
import { SubmitGuard } from "@/components/submit-guard";
import { ToastProvider } from "@/components/ui/toast";
import { siteUrl } from "@/config/site";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  applicationName: "Sarvalaya",
  title: {
    default: "Sarvalaya – One stop shop for all your spiritual needs",
    template: "%s · Sarvalaya",
  },
  description: "Sarvalaya – One stop shop for all your spiritual needs. Sacred idols and pooja essentials.",
  // Link previews (WhatsApp, Facebook, X): each page's picture comes from its opengraph-image file.
  openGraph: { type: "website", siteName: "Sarvalaya", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#ecd3a6",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="sandalwood" data-scroll-behavior="smooth" suppressHydrationWarning className={`${cormorant.variable} ${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ground font-sans text-base text-cream">
        <Script id="sarvalaya-theme" strategy="beforeInteractive">
          {/* Sandalwood is the default (data-theme on <html> above). This switches to the dark purple
              look before the page is drawn, only for someone who chose it, so it never flashes
              sandalwood first ("burgundy" is what the retired dark theme saved). The staff panel
              (/admin) keeps its own choice, apart from the shop's. */}
          {`(function(){document.documentElement.classList.add("js");try{var key=(location.pathname+"/").indexOf("/admin/")===0?"sarvalaya-staff-theme":"sarvalaya-theme";var saved=localStorage.getItem(key);if(saved==="purple"||saved==="burgundy"){document.documentElement.removeAttribute("data-theme");var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content","#1f0b30");}}catch(e){}})();`}
        </Script>
        <SubmitGuard />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
