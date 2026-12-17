"use client";

import { useActionState, useEffect, useRef } from "react";
import type { OrderStatus } from "@/generated/prisma/client";
import type { Method, OrderStep } from "@/lib/admin/orders";
import { advanceOrder, addOrderNote, type OrderActionState } from "../actions";
import { Field, inputClass, outlineButtonClass, primaryButtonClass } from "../../ui";

type StepFormsProps = {
  number: string;
  status: OrderStatus;
  steps: OrderStep[];
  method: Method;
  deliveryFree: boolean;
  shortOfStock: string[];
};

const stepButton: Record<Exclude<OrderStep, "cancel">, (method: Method) => string> = {
  confirm: () => "Confirm the order",
  pack: (method) => (method === "pickup" ? "Mark packed: ready to collect" : "Mark packed"),
  ship: () => "Mark shipped",
  deliver: (method) => (method === "pickup" ? "Mark collected" : "Mark delivered"),
};

const stepHelp: Record<Exclude<OrderStep, "cancel">, (method: Method) => string> = {
  confirm: (method) =>
    method === "pickup"
      ? "Call the customer first and agree when they will collect and how they will pay. Confirming takes the pieces out of stock."
      : "Call the customer first and agree the delivery charge and how they will pay. Confirming takes the pieces out of stock.",
  pack: (method) => (method === "pickup" ? "When it’s packed, let the customer know it’s ready to collect." : "Pack the pieces safely for the journey."),
  ship: () => "Add the courier and tracking number if there is one, then send them to the customer.",
  deliver: (method) => (method === "pickup" ? "When the customer has collected and paid." : "When the customer has received it."),
};

/** The order's next step (and a way to cancel), with the details each step needs. */
export function StepForms({ number, steps, method, deliveryFree, shortOfStock }: StepFormsProps) {
  const [state, action, pending] = useActionState<OrderActionState | null, FormData>(advanceOrder, null);
  const forward = steps.find((step): step is Exclude<OrderStep, "cancel"> => step !== "cancel");

  return (
    <div className="flex flex-col gap-5">
      {state ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "border-l-2 border-gold pl-3 text-sm text-cream" : "border-l-2 border-saffron pl-3 text-sm text-cream"}>
          {state.message}
        </p>
      ) : null}

      {forward ? (
        <form action={action} className="flex flex-col gap-4">
          <input type="hidden" name="number" value={number} />
          <input type="hidden" name="step" value={forward} />
          <p className="text-sm text-cream/80">{stepHelp[forward](method)}</p>

          {forward === "confirm" && shortOfStock.length > 0 ? (
            <div role="alert" className="border-l-2 border-saffron pl-3 text-sm text-cream">
              <p className="font-semibold">Not enough stock to confirm:</p>
              <ul className="mt-1 list-disc pl-4">
                {shortOfStock.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {forward === "confirm" && method === "delivery" ? (
            <Field
              label="Delivery charge agreed (₹)"
              htmlFor="shipping"
              hint={deliveryFree ? "This order is over the free delivery amount. Leave it empty for free delivery." : "Leave it empty if there is no charge."}
            >
              <input id="shipping" name="shipping" type="number" inputMode="decimal" min={0} step="1" placeholder="0" className={inputClass} />
            </Field>
          ) : null}

          {forward === "ship" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <Field label="Courier (optional)" htmlFor="courier">
                <input id="courier" name="courier" type="text" maxLength={80} placeholder="e.g. India Post, DTDC" className={inputClass} />
              </Field>
              <Field label="Tracking number (optional)" htmlFor="tracking">
                <input id="tracking" name="tracking" type="text" maxLength={80} className={inputClass} />
              </Field>
            </div>
          ) : null}

          <Field label="Note for the history (optional)" htmlFor="step-note">
            <textarea id="step-note" name="note" rows={2} maxLength={1000} placeholder={forward === "confirm" ? "e.g. Paying by UPI on delivery" : undefined} className={`${inputClass} py-2`} />
          </Field>

          <button type="submit" disabled={pending} aria-busy={pending || undefined} className={primaryButtonClass}>
            {pending ? "Saving…" : stepButton[forward](method)}
          </button>
        </form>
      ) : null}

      {steps.includes("cancel") ? (
        <details className="group border-t border-line pt-4">
          <summary className="cursor-pointer text-sm text-cream/80 hover:text-gold">Cancel this order…</summary>
          <form action={action} className="mt-3 flex flex-col gap-3">
            <input type="hidden" name="number" value={number} />
            <input type="hidden" name="step" value="cancel" />
            <Field label="Why is it cancelled?" htmlFor="cancel-note" hint="Any stock this order took is put back, and a discount code it used counts one use less.">
              <textarea id="cancel-note" name="note" rows={2} required maxLength={1000} placeholder="e.g. Customer changed their mind on the call" className={`${inputClass} py-2`} />
            </Field>
            <button type="submit" disabled={pending} aria-busy={pending || undefined} className={outlineButtonClass}>
              {pending ? "Saving…" : "Cancel the order"}
            </button>
          </form>
        </details>
      ) : null}
    </div>
  );
}

export function NoteForm({ number }: { number: string }) {
  const [state, action, pending] = useActionState<OrderActionState | null, FormData>(addOrderNote, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
      <input type="hidden" name="number" value={number} />
      <label htmlFor="history-note" className="text-sm font-semibold text-cream">
        Add a note
      </label>
      <textarea id="history-note" name="note" rows={2} maxLength={1000} placeholder="e.g. Called, no answer. Try again in the evening." className={`${inputClass} py-2`} />
      {state && !state.ok ? (
        <p role="alert" className="text-sm text-saffron">
          {state.message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${outlineButtonClass} self-start`}>
        {pending ? "Adding…" : "Add note"}
      </button>
    </form>
  );
}
