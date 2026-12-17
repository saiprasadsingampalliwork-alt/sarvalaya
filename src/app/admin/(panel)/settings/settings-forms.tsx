"use client";

import { useEditorGuard } from "../editor-guard";
import { useActionState } from "react";
import { FieldError, FormMessage, SubmitButton, SwitchField } from "../form-bits";
import { Field, inputClass } from "../ui";
import { saveBusinessRules, saveStoreDetails, type SettingsState } from "./actions";

type Values = Record<string, string>;

function useForm(action: (previous: SettingsState | null, formData: FormData) => Promise<SettingsState>, initial: Values) {
  const [state, formAction] = useActionState<SettingsState | null, FormData>(action, null);
  const { formRef } = useEditorGuard({ saved: state?.ok ? state : null });
  const typed = state && !state.ok ? state.values : undefined;
  const value = (field: string) => typed?.[field] ?? initial[field] ?? "";
  const input = (field: string, label: string, options: { hint?: string; placeholder?: string; type?: string; prefix?: string; suffix?: string; inputMode?: "numeric" | "email" | "tel" } = {}) => (
    <Field label={label} htmlFor={field} hint={options.hint}>
      <span className="flex items-center rounded-[2px] border border-line bg-band focus-within:border-gold">
        {options.prefix ? <span className="pl-3 text-sm text-cream/55">{options.prefix}</span> : null}
        <input
          id={field}
          name={field}
          type={options.type ?? "text"}
          inputMode={options.inputMode}
          placeholder={options.placeholder}
          defaultValue={value(field)}
          aria-invalid={state?.errors?.[field] ? true : undefined}
          aria-describedby={state?.errors?.[field] ? `${field}-error` : undefined}
          className="min-h-11 w-full bg-transparent px-3 text-cream placeholder:text-cream/40 focus:outline-none"
        />
        {options.suffix ? <span className="pr-3 text-sm whitespace-nowrap text-cream/55">{options.suffix}</span> : null}
      </span>
      <FieldError id={`${field}-error`} message={state?.errors?.[field]} />
    </Field>
  );
  return { state, formAction, formRef, typed, value, input };
}

export function StoreDetailsForm({ initial }: { initial: Values }) {
  const { state, formAction, formRef, value, input } = useForm(saveStoreDetails, initial);
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {input("phone", "Phone", { placeholder: "+91 98765 43210", inputMode: "tel", hint: "Leave empty to hide it." })}
        {input("whatsapp", "WhatsApp", { placeholder: "+91 98765 43210", inputMode: "tel", hint: "Leave empty to hide it." })}
        {input("email", "Email", { placeholder: "hello@sarvalaya.in", inputMode: "email", hint: "Leave empty to hide it." })}
        {input("hours", "Opening hours", { placeholder: "Open daily, 9:30 AM to 9:30 PM" })}
      </div>
      <fieldset className="flex flex-col gap-5 border-t border-line pt-5">
        <legend className="mb-1 text-sm font-semibold text-cream">Store address (for pickup and the footer)</legend>
        {input("line1", "Address line 1")}
        {input("line2", "Address line 2 (optional)")}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {input("city", "City")}
          {input("state", "State")}
          {input("pincode", "PIN code", { inputMode: "numeric" })}
        </div>
        {input("landmark", "Landmark (optional)", { placeholder: "Beside Indian Bank" })}
      </fieldset>
      <Field label="Footer line" htmlFor="footerLine" hint="The short description at the bottom of every page.">
        <textarea id="footerLine" name="footerLine" rows={3} maxLength={240} defaultValue={value("footerLine")} className={`${inputClass} py-2`} />
        <FieldError id="footerLine-error" message={state?.errors?.footerLine} />
      </Field>
      <FormMessage state={state} />
      <SubmitButton className="self-start">Save store details</SubmitButton>
    </form>
  );
}

export function BusinessRulesForm({ initial, codEnabled }: { initial: Values; codEnabled: boolean }) {
  const { state, formAction, formRef, typed, input } = useForm(saveBusinessRules, initial);
  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      {input("freeShipping", "Free delivery on orders above", { prefix: "₹", inputMode: "numeric", hint: "Shown in the cart, checkout and product pages. 0 makes every delivery free." })}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {input("dispatchDays", "Usually dispatched within", { suffix: "days", inputMode: "numeric", hint: "Empty hides the promise." })}
        {input("damageHours", "Report damage within", { suffix: "hours", inputMode: "numeric" })}
        {input("returnDays", "Change-of-mind returns within", { suffix: "days", inputMode: "numeric", hint: "Empty means no change-of-mind returns." })}
        {input("lowStock", "Warn me when stock is at or below", { suffix: "pieces", inputMode: "numeric", hint: "For the Overview and the stock list." })}
      </div>
      <SwitchField name="codEnabled" label="Offer cash on delivery" hint="Changes the payment line on product pages." defaultChecked={typed ? typed.codEnabled === "on" : codEnabled} />
      <FormMessage state={state} />
      <SubmitButton className="self-start">Save rules</SubmitButton>
    </form>
  );
}
