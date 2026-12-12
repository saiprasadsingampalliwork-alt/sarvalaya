import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogoLoader } from "@/components/logo-loader";
import { Container } from "@/components/ui/container";
import { getCustomer, safeNext } from "@/lib/account/session";
import { RegisterForm } from "../account-forms";

export const metadata: Metadata = { title: "Create an account", robots: { index: false, follow: true } };

type SearchParams = Promise<{ next?: string }>;

export default function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Container className="py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <h1 className="font-serif text-4xl leading-tight font-bold text-cream sm:text-5xl">Create an account</h1>
        <p className="mt-3 leading-relaxed text-cream/80">Keep track of your orders, and check out faster next time. You can still order without one.</p>
        <div className="mt-8">
          <Suspense fallback={<LogoLoader label="Loading" />}>
            <Register searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </Container>
  );
}

async function Register({ searchParams }: { searchParams: SearchParams }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  return <RegisterForm next={next} />;
}
