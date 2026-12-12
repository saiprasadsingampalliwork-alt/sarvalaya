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
  themeColor: "#2B0A0F",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${cormorant.variable} ${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ground font-sans text-base text-cream">
        <Script id="sarvalaya-theme" strategy="beforeInteractive">
          {/* Applies the saved theme before the page is drawn, so it never flashes burgundy first.
              The staff panel (/admin) keeps its own choice, apart from the shop's.
              Gold & purple (switched off): "purple" with bar colour "#1f0b30" in place of
              "sandalwood" and "#ecd3a6" below. */}
          {`(function(){document.documentElement.classList.add("js");try{var key=(location.pathname+"/").indexOf("/admin/")===0?"sarvalaya-staff-theme":"sarvalaya-theme";if(localStorage.getItem(key)==="sandalwood"){document.documentElement.setAttribute("data-theme","sandalwood");var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content","#ecd3a6");}}catch(e){}})();`}
        </Script>
        <SubmitGuard />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
