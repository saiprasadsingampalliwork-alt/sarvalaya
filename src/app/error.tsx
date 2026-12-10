"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { store } from "@/config/store";

/**
 * Shown when a page fails to load (for example the database is briefly unreachable). The
 * header and footer stay, so the customer can try again or go elsewhere.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <Container className="py-16 sm:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <p className="text-sm font-semibold tracking-[0.2em] text-gold uppercase">Something went wrong</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">This page didn’t load</h1>
        <p className="mt-4 text-lg leading-relaxed text-cream/80">
          It’s a problem on our side, not yours. Please try again in a moment.
          {store.phone ? ` If it keeps happening, call us on ${store.phone.display}.` : ""}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => retry()}>
            Try again
          </Button>
          <Button href="/" variant="outline">
            Go to the home page
          </Button>
        </div>
        {digest ? <p className="mt-8 text-xs text-cream/50">Reference: {digest}</p> : null}
      </div>
    </Container>
  );
}
