import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogoLoader } from "@/components/logo-loader";
import { formatDateTime } from "@/lib/admin/orders";
import { requireStaff } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "../sign-out-button";
import { PageTitle, Panel } from "../ui";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Account" />
      <Suspense fallback={<LogoLoader label="Loading your account" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const staff = await requireStaff();
  // Only owners see who else has an account; staff from outside the family needn't see everyone's email.
  const team = staff.role === "OWNER" ? await prisma.staffUser.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true } }) : [];

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <Panel title="You">
        <p className="text-lg font-semibold text-cream">{staff.name}</p>
        <p className="text-sm text-cream/75">{staff.email}</p>
        <SignOutButton variant="outline" className="mt-4" />
      </Panel>
      <Panel title="Change your password">
        <PasswordForm />
      </Panel>
      {staff.role === "OWNER" ? (
      <Panel title="Staff accounts" className="xl:col-span-2">
        <ul className="divide-y divide-line">
          {team.map((person) => (
            <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <span>
                <span className="font-semibold text-cream">{person.name}</span> <span className="text-cream/65">{person.email}</span>
              </span>
              <span className="text-cream/65">
                {!person.isActive ? "Switched off" : person.lastLoginAt ? `Last signed in ${formatDateTime(person.lastLoginAt)}` : "Not signed in yet"}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-cream/65">
          To add someone, choose what they can use or reset a forgotten password, go to{" "}
          <Link href="/admin/staff" className="text-gold underline underline-offset-4">
            Staff
          </Link>
          .
        </p>
      </Panel>
      ) : null}
    </div>
  );
}
