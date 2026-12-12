import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { formatDateTime } from "@/lib/admin/orders";
import { requireStaff } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { signOut } from "../../auth-actions";
import { SubmitButton } from "../form-bits";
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
  const team = await prisma.staffUser.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true, isActive: true, lastLoginAt: true } });

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <Panel title="You">
        <p className="text-lg font-semibold text-cream">{staff.name}</p>
        <p className="text-sm text-cream/75">{staff.email}</p>
        <form action={signOut} className="mt-4">
          <SubmitButton variant="outline" pendingText="Signing out…">
            Sign out
          </SubmitButton>
        </form>
      </Panel>
      <Panel title="Change your password">
        <PasswordForm />
      </Panel>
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
        <p className="mt-3 text-xs text-cream/65">To add someone or reset a forgotten password, ask the developer for now.</p>
      </Panel>
    </div>
  );
}
