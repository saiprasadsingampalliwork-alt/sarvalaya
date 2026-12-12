import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { getStaff } from "@/lib/admin/session";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <BrandMark className="size-16" />
          <h1 className="mt-5 font-serif text-3xl font-bold text-cream">Sarvalaya staff</h1>
          <p className="mt-2 text-sm text-cream/70">Sign in to see orders, stock and call-back requests.</p>
        </div>
        <Suspense fallback={<div className="mt-8 h-72" />}>
          <AlreadySignedIn />
        </Suspense>
      </div>
    </div>
  );
}

/** Someone already signed in goes straight to the panel. */
async function AlreadySignedIn() {
  if (await getStaff()) redirect("/admin");
  return <SignInForm />;
}
