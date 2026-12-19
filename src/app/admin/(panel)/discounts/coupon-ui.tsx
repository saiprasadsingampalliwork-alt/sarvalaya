"use client";

import { useEditorGuard } from "../editor-guard";
import { useActionState, useState} from "react";
import { cn } from "@/lib/cn";
import { ConfirmButton, FieldError, FormMessage, SubmitButton, SwitchField } from "../form-bits";
import { Field, Panel } from "../ui";
import { deleteCoupon, saveCoupon, setCouponActive, type CouponState } from "./actions";
import { useBusy } from "@/lib/use-busy";

export function CouponActions({ id, isActive, used }: { id: string; isActive: boolean; used: boolean }) {
  const { pending, run } = useBusy();
  const [message, setMessage] = useState<CouponState | null>(null);
  return (
    <span className={cn("flex flex-wrap items-center gap-2 max-sm:flex-1 max-sm:flex-nowrap", pending && "opacity-70")}>
      <button type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => run("active", () => setCouponActive(id, !isActive))} className="inline-flex min-h-9 items-center justify-center rounded-[3px] border border-line px-3 text-sm whitespace-nowrap text-cream/85 hover:border-gold max-sm:flex-auto">
        {isActive ? "Switch off" : "Switch on"}
      </button>
      {used ? null : <ConfirmButton compact label="Delete" confirmLabel="Delete" question="Delete this code?" onConfirm={async () => setMessage(await deleteCoupon(id))} />}
      {message && !message.ok ? <span className="text-xs text-saffron">{message.message}</span> : null}
    </span>
  );
}

type Values = Record<string, string> & { type: "PERCENT" | "FLAT" };

export function CouponForm({ initial, isActive, firstOrderOnly }: { initial: Values; isActive: boolean; firstOrderOnly: boolean }) {
  const [state, action] = useActionState<CouponState | null, FormData>(saveCoupon, null);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });
  const typed = state && !state.ok ? state.values : undefined;
  const value = (field: string) => typed?.[field] ?? initial[field] ?? "";
  const [type, setType] = useState<"PERCENT" | "FLAT">((typed?.type as "PERCENT" | "FLAT") ?? initial.type);
  const error = (field: string) => state?.errors?.[field];

  const input = (field: string, label: string, options: { hint?: string; prefix?: string; suffix?: string; type?: string; placeholder?: string; upper?: boolean } = {}) => (
    <Field label={label} htmlFor={field} hint={options.hint}>
      <span className="flex items-center rounded-[2px] border border-line bg-band focus-within:border-gold">
        {options.prefix ? <span className="pl-3 text-sm text-cream/55">{options.prefix}</span> : null}
        <input
          id={field}
          name={field}
          type={options.type ?? "text"}
          placeholder={options.placeholder}
          defaultValue={value(field)}
          aria-invalid={error(field) ? true : undefined}
          aria-describedby={error(field) ? `${field}-error` : undefined}
          className={cn("min-h-11 w-full bg-transparent px-3 text-cream placeholder:text-cream/40 focus:outline-none [color-scheme:dark]", options.upper && "uppercase")}
        />
        {options.suffix ? <span className="pr-3 text-sm text-cream/55">{options.suffix}</span> : null}
      </span>
      <FieldError id={`${field}-error`} message={error(field)} />
    </Field>
  );

  return (
    <form ref={formRef} action={action} className="grid grid-cols-1 max-w-4xl items-start gap-6 lg:grid-cols-2">
      <input type="hidden" name="id" value={initial.id} />
      <Panel title="The code" className="rounded-[6px]">
        <div className="flex flex-col gap-5">
          {input("code", "Code customers type", { placeholder: "DIWALI10", upper: true, hint: "Letters and numbers; it isn’t case-sensitive." })}
          {input("description", "Note for the team (optional)", { placeholder: "Diwali 2026 Instagram offer" })}
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-cream">Discount</legend>
            <div className="flex gap-2">
              {(["PERCENT", "FLAT"] as const).map((option) => (
                <label key={option} className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-line px-3 text-sm text-cream has-[:checked]:border-gold has-[:checked]:bg-gold/15">
                  <input type="radio" name="type" value={option} checked={type === option} onChange={() => setType(option)} className="accent-[var(--gold)]" />
                  {option === "PERCENT" ? "Percentage off" : "Fixed amount off"}
                </label>
              ))}
            </div>
          </fieldset>
          {type === "PERCENT" ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {input("percent", "Percentage", { suffix: "%", placeholder: "10" })}
              {input("maxDiscount", "Most it can take off (optional)", { prefix: "₹", placeholder: "500" })}
            </div>
          ) : (
            input("flat", "Amount off", { prefix: "₹", placeholder: "200" })
          )}
        </div>
      </Panel>
      <div className="flex flex-col gap-6">
        <Panel title="Limits" className="rounded-[6px]">
          <div className="flex flex-col gap-5">
            {input("minOrder", "Minimum order (optional)", { prefix: "₹", placeholder: "1999" })}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {input("startsAt", "Starts (optional)", { type: "date" })}
              {input("endsAt", "Ends (optional)", { type: "date", hint: "Works until the end of that day." })}
            </div>
            {input("maxUses", "Total uses allowed (optional)", { placeholder: "100", hint: "Across all customers. Empty for no limit." })}
            <SwitchField
              name="firstOrderOnly"
              label="First order only"
              hint="Only for customers ordering for the first time: no earlier order from the same account, mobile number or email. Cancelled and refunded orders don’t count."
              defaultChecked={typed ? typed.firstOrderOnly === "on" : firstOrderOnly}
            />
            <SwitchField name="isActive" label="Customers can use this code" defaultChecked={typed ? typed.isActive === "on" : isActive} />
          </div>
        </Panel>
        <FormMessage state={state} />
        <SubmitButton className="self-start">{initial.id ? "Save discount" : "Create discount"}</SubmitButton>
      </div>
    </form>
  );
}
