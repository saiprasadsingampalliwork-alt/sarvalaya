import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Mukta } from "next/font/google";
import Script from "next/script";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PullToRefresh } from "@/components/pull-to-refresh";
import { ToastProvider } from "@/components/ui/toast";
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
  title: {
    default: "Sarvalaya – One stop shop for all your spiritual needs",
    template: "%s · Sarvalaya",
  },
  description: "Sarvalaya – One stop shop for all your spiritual needs. Sacred idols and pooja essentials.",
};

export const viewport: Viewport = {
  themeColor: "#2B0A0F",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${cormorant.variable} ${mukta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ground font-sans text-base text-cream">
        <Script id="sarvalaya-theme" strategy="beforeInteractive">
          {`(function(){document.documentElement.classList.add("js");try{if(localStorage.getItem("sarvalaya-theme")==="purple"){document.documentElement.setAttribute("data-theme","purple");var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content","#1f0b30");}}catch(e){}})();`}
        </Script>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:bg-gold focus:px-3.5 focus:py-2 focus:font-semibold focus:text-ground"
        >
          Skip to content
        </a>
        <ToastProvider>
          <PullToRefresh />
          <Header />
          {/* overflow-x: clip stops content that slides in from the side (reveal animations) from
              widening the page on phones; unlike hidden it keeps sticky and pinned sections working. */}
          <main id="main" className="flex-1 overflow-x-clip">
            {children}
          </main>
          <Footer />
        </ToastProvider>
      </body>
    </html>
  );
}
