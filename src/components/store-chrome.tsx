import type { ReactNode } from "react";
import { BackToTop } from "@/components/back-to-top";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { PullToRefresh } from "@/components/pull-to-refresh";

/**
 * The shop's header, footer and helpers around a page. Used by the store's layout and by the
 * site-wide not-found page (which sits outside the store's route group). The staff panel at
 * /admin has its own layout without it.
 */
export function StoreChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:bg-gold focus:px-3.5 focus:py-2 focus:font-semibold focus:text-ground"
      >
        Skip to content
      </a>
      <PullToRefresh />
      <Header />
      {/* overflow-x: clip stops content that slides in from the side (reveal animations) from
          widening the page on phones; unlike hidden it keeps sticky and pinned sections working. */}
      <main id="main" className="flex-1 overflow-x-clip">
        {children}
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
