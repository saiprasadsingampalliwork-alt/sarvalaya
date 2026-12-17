"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/admin/password-rules";
import { panelSections, type StaffRole } from "@/lib/admin/sections";
import { useBusy } from "@/lib/use-busy";
import { createStaff, resetStaffPassword, setStaffActive, updateStaff, type StaffState } from "./actions";
import { FieldError, FormMessage, SubmitButton } from "../form-bits";
import { Field, inputClass, outlineButtonClass } from "../ui";

/** Owner or staff, and for staff the sections they may use. */
function AccessFields({ idPrefix, role: startRole, sections }: { idPrefix: string; role: StaffRole; sections: readonly string[] }) {
  const [role, setRole] = useState<StaffRole>(startRole);
  return (
    <>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-semibold text-cream">Access</legend>
        <label className="flex items-start gap-3 text-sm">
          <input type="radio" name="role" value="STAFF" checked={role === "STAFF"} onChange={() => setRole("STAFF")} className="mt-1 accent-gold" />
          <span>
            <span className="block font-semibold text-cream">Staff</span>
            <span className="block text-xs text-cream/65">Only the sections ticked below.</span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input type="radio" name="role" value="OWNER" checked={role === "OWNER"} onChange={() => setRole("OWNER")} className="mt-1 accent-gold" />
          <span>
            <span className="block font-semibold text-cream">Owner</span>
            <span className="block text-xs text-cream/65">Everything, including this Staff page.</span>
          </span>
        </label>
      </fieldset>
      {role === "STAFF" ? (
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-cream">Sections they can use</legend>
          <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {panelSections.map((section) => (
              <label key={section.key} htmlFor={`${idPrefix}-${section.key}`} className="flex items-start gap-3 text-sm">
                <input id={`${idPrefix}-${section.key}`} type="checkbox" name="sections" value={section.key} defaultChecked={sections.includes(section.key)} className="mt-1 accent-gold" />
                <span>
                  <span className="block text-cream">{section.label}</span>
                  <span className="block text-xs text-cream/60">{section.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </>
  );
}

export function NewStaffForm() {
  const [state, action] = useActionState<StaffState | null, FormData>(createStaff, null);
  const errors = state?.errors ?? {};
  // React clears the form after each try; a failed try puts back what was typed (not the passwords).
  const values = state?.ok ? undefined : state?.values;

  return (
    <form action={action} className="flex max-w-2xl flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Name" htmlFor="new-name">
          <input id="new-name" name="name" required maxLength={80} autoComplete="off" defaultValue={values?.name} aria-invalid={errors.name ? true : undefined} aria-describedby="new-name-error" className={inputClass} />
          <FieldError id="new-name-error" message={errors.name} />
        </Field>
        <Field label="Email" htmlFor="new-email" hint="They sign in with this.">
          <input id="new-email" name="email" type="email" required autoComplete="off" defaultValue={values?.email} aria-invalid={errors.email ? true : undefined} aria-describedby="new-email-error" className={inputClass} />
          <FieldError id="new-email-error" message={errors.email} />
        </Field>
        <Field label="Starting password" htmlFor="new-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters. They can change it under Account.`}>
          <input id="new-password" name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" aria-invalid={errors.password ? true : undefined} aria-describedby="new-password-error" className={inputClass} />
          <FieldError id="new-password-error" message={errors.password} />
        </Field>
        <Field label="Password again" htmlFor="new-again">
          <input id="new-again" name="again" type="password" required autoComplete="new-password" aria-invalid={errors.again ? true : undefined} aria-describedby="new-again-error" className={inputClass} />
          <FieldError id="new-again-error" message={errors.again} />
        </Field>
      </div>
      <AccessFields key={JSON.stringify(state)} idPrefix="new" role={values?.role ?? "STAFF"} sections={values?.sections ?? []} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Adding…" className="self-start">
        Add staff member
      </SubmitButton>
    </form>
  );
}

type Person = { id: string; name: string; role: StaffRole; sections: string[]; isActive: boolean };

export function EditStaffForm({ person }: { person: Person }) {
  const [state, action] = useActionState<StaffState | null, FormData>(updateStaff, null);
  // React clears the form after each save; a failed save puts back what was chosen instead of the saved access.
  const values = state && !state.ok ? state.values : undefined;
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="id" value={person.id} />
      <Field label="Name" htmlFor={`name-${person.id}`}>
        <input id={`name-${person.id}`} name="name" required maxLength={80} defaultValue={values?.name ?? person.name} className={`${inputClass} max-w-sm`} />
      </Field>
      <AccessFields key={JSON.stringify(state)} idPrefix={person.id} role={values?.role ?? person.role} sections={values?.sections ?? person.sections} />
      <FormMessage state={state} />
      <SubmitButton className="self-start">Save changes</SubmitButton>
    </form>
  );
}

/** Switching off signs the person out at once, so it asks first; switching back on doesn't need to. */
export function ActiveButton({ id, name, isActive }: { id: string; name: string; isActive: boolean }) {
  const { pending, run } = useBusy();
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState<StaffState | null>(null);
  const change = () =>
    run("active", async () => {
      setMessage(await setStaffActive(id, !isActive));
      setAsking(false);
    });

  return (
    <span className="inline-flex flex-col items-start gap-2">
      {asking ? (
        <span className="inline-flex flex-wrap items-center gap-2 text-sm">
          <span className="text-cream">Switch off {name}? They’ll be signed out straight away.</span>
          <button
            type="button"
            disabled={pending}
            aria-busy={pending || undefined}
            onClick={change}
            className="inline-flex min-h-9 items-center rounded-[2px] border border-saffron bg-saffron px-3 font-semibold text-on-saffron disabled:opacity-60"
          >
            Yes, switch off
          </button>
          <button type="button" disabled={pending} onClick={() => setAsking(false)} className="min-h-9 px-2 text-cream/75 underline underline-offset-4 disabled:opacity-50">
            Keep it on
          </button>
        </span>
      ) : (
        <button
          type="button"
          disabled={pending}
          aria-busy={pending || undefined}
          onClick={() => (isActive ? setAsking(true) : change())}
          className={outlineButtonClass}
        >
          {isActive ? "Switch off" : "Switch back on"}
        </button>
      )}
      <FormMessage state={message} />
    </span>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  const [state, action] = useActionState<StaffState | null, FormData>(resetStaffPassword, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="flex max-w-md flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <Field label="New password" htmlFor={`reset-${id}`} hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}>
        <input id={`reset-${id}`} name="password" type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="New password again" htmlFor={`reset-again-${id}`}>
        <input id={`reset-again-${id}`} name="again" type="password" required autoComplete="new-password" className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton variant="outline" className="self-start">
        Set new password
      </SubmitButton>
    </form>
  );
}
