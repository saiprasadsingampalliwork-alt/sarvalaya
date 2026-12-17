import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoLoader } from "@/components/logo-loader";
import { formatDateTime } from "@/lib/admin/orders";
import { allowedSections } from "@/lib/admin/sections";
import { requireOwner } from "@/lib/admin/session";
import { prisma } from "@/lib/prisma";
import { PageTitle, Panel } from "../ui";
import { ActiveButton, EditStaffForm, NewStaffForm, ResetPasswordForm } from "./staff-forms";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Staff" text="Add people to the staff panel and choose which sections each one can use. Only owners see this page." />
      <Suspense fallback={<LogoLoader label="Loading the staff list" />}>
        <Staff />
      </Suspense>
    </div>
  );
}

async function Staff() {
  const me = await requireOwner();
  const team = await prisma.staffUser.findMany({
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, sections: true, isActive: true, lastLoginAt: true, lockedUntil: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <Panel title={`Staff accounts (${team.length})`}>
        <ul className="flex flex-col divide-y divide-line">
          {team.map((person) => {
            const self = person.id === me.id;
            const locked = person.lockedUntil && person.lockedUntil > new Date();
            return (
              <li key={person.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-cream">
                      {person.name}
                      {self ? <span className="font-normal text-cream/60"> (you)</span> : null}
                    </p>
                    <p className="text-sm text-cream/70">{person.email}</p>
                    <p className="mt-1 text-xs text-cream/60">
                      {!person.isActive ? "Switched off" : person.lastLoginAt ? `Last signed in ${formatDateTime(person.lastLoginAt)}` : "Not signed in yet"}
                      {locked ? " · Locked for a few minutes after wrong passwords" : null}
                    </p>
                  </div>
                  <span className={person.role === "OWNER" ? "rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-ground" : "rounded-full border border-line px-2.5 py-0.5 text-xs text-cream/80"}>
                    {person.role === "OWNER" ? "Owner" : "Staff"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-cream/80">
                  {person.role === "OWNER" ? "Can use every section and this Staff page." : `Can use: ${allowedSections(person).map((section) => section.label).join(", ") || "nothing yet"}.`}
                </p>
                <details className="mt-3 rounded-[4px] border border-line">
                  <summary className="cursor-pointer px-4 py-2.5 text-sm font-semibold text-gold">Change access{self ? "" : ", password or switch off"}</summary>
                  <div className="flex flex-col gap-6 border-t border-line p-4">
                    <EditStaffForm person={person} />
                    {self ? (
                      <p className="text-xs text-cream/65">To change your own password, use Account.</p>
                    ) : (
                      <>
                        <div className="border-t border-line pt-5">
                          <h3 className="mb-3 text-sm font-semibold text-cream">Forgotten password</h3>
                          <ResetPasswordForm id={person.id} />
                        </div>
                        <div className="flex flex-col items-start gap-2 border-t border-line pt-5">
                          <h3 className="text-sm font-semibold text-cream">{person.isActive ? "Switch off" : "Switched off"}</h3>
                          <p className="text-xs text-cream/65">
                            {person.isActive
                              ? "They're signed out at once and can't sign in. Their name stays on the orders they worked on."
                              : "They can't sign in. Switch them back on to let them in again."}
                          </p>
                          <ActiveButton id={person.id} name={person.name} isActive={person.isActive} />
                        </div>
                      </>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Add a staff member">
        <NewStaffForm />
      </Panel>
    </div>
  );
}
