import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { getCustomer, safeNext } from "@/lib/account/session";
import { getSettings } from "@/lib/settings";
import { SignInForm } from "../account-forms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

type SearchParams = Promise<{ next?: string }>;

export default function SignInPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <h1 className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">Sign in</h1>
        <p className="mt-3 leading-relaxed text-cream/80">See your orders, and check out faster with your details filled in.</p>
        <div className="mt-8">
          <Suspense fallback={<LogoLoader label="Loading" />}>
            <SignIn searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </Container>
  );
}

async function SignIn({ searchParams }: { searchParams: SearchParams }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  const { store } = await getSettings();
  return <SignInForm next={next} phone={store.phone || null} />;
}
