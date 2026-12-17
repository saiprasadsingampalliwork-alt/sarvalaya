"use client";

import { useActionState, useState } from "react";
import { ConfirmButton, FormMessage } from "../form-bits";
import { Field, inputClass, outlineButtonClass, primaryButtonClass } from "../ui";
import { useBusy } from "@/lib/use-busy";
import { continueAnnouncement, sendAnnouncement, sendTestAnnouncement, stopAnnouncement, stopOffersFor, type AnnounceState } from "./actions";

export function AnnounceForm({ recipients, language, defaultTemplate }: { recipients: number; language: string; defaultTemplate: string }) {
  const [testState, testAction, testing] = useActionState(sendTestAnnouncement, null as AnnounceState);
  const [sendState, sendAction, sending] = useActionState(sendAnnouncement, null as AnnounceState);
  const [confirming, setConfirming] = useState(false);
  const busy = testing || sending;
  const people = `${recipients} customer${recipients === 1 ? "" : "s"}`;

  return (
    <form className="flex flex-col gap-4" onSubmit={() => setConfirming(false)}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Template name" htmlFor="wa-template" hint="Exactly as approved in WhatsApp Manager, in the Marketing category.">
          <input id="wa-template" name="template" defaultValue={defaultTemplate} required className={inputClass} autoComplete="off" spellCheck={false} />
        </Field>
        <Field label="Language code" htmlFor="wa-language" hint="As approved, e.g. en or en_US.">
          <input id="wa-language" name="language" defaultValue={language} required className={inputClass} autoComplete="off" spellCheck={false} />
        </Field>
      </div>
      <Field label="Values for {{1}}, {{2}}…" htmlFor="wa-values" hint="One line for each {{n}} in the template, in order. Write {name} for the customer's first name.">
        <textarea id="wa-values" name="values" rows={4} defaultValue={"{name}\n"} className={`${inputClass} py-2`} />
      </Field>
      <Field label="Picture link (only for templates with a picture)" htmlFor="wa-image" hint="An https:// link to a JPG or PNG, e.g. a product photo's address.">
        <input id="wa-image" name="imageUrl" type="url" inputMode="url" className={inputClass} placeholder="https://" />
      </Field>

      <div className="flex flex-col gap-3 rounded-[4px] border border-line p-4">
        <p className="text-sm font-semibold text-cream">1. Send a test first</p>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Test number" htmlFor="wa-test-phone">
            <input id="wa-test-phone" name="testPhone" inputMode="tel" autoComplete="off" placeholder="10-digit mobile" className={`${inputClass} w-48`} />
          </Field>
          <button type="submit" formAction={testAction} disabled={busy} aria-busy={testing || undefined} className={outlineButtonClass}>
            {testing ? "Sending test…" : "Send test"}
          </button>
        </div>
        <FormMessage state={testState} />
      </div>

      <div className="flex flex-col gap-3 rounded-[4px] border border-line p-4">
        <p className="text-sm font-semibold text-cream">2. Send to everyone who agreed</p>
        {confirming ? (
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-cream">Send this to {people}? It can&rsquo;t be taken back.</span>
            <button type="submit" formAction={sendAction} disabled={busy} aria-busy={sending || undefined} className={primaryButtonClass}>
              {sending ? "Starting…" : `Yes, send to ${people}`}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="min-h-11 px-2 text-cream/75 underline underline-offset-4">
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy || recipients === 0} onClick={() => setConfirming(true)} className={`${primaryButtonClass} self-start`}>
            Send to {people}
          </button>
        )}
        <FormMessage state={sendState} />
      </div>
    </form>
  );
}

export function StopOffersButton({ phone }: { phone: string }) {
  return <ConfirmButton label="Stop offers" confirmLabel="Stop" question={`Stop offers to ${phone}?`} onConfirm={() => stopOffersFor(phone)} />;
}

/** Continue (only once it has stopped part-way) and Stop, for an announcement that hasn't finished. */
export function AnnouncementControls({ id, stalled }: { id: string; stalled: boolean }) {
  const lock = useBusy();
  const [message, setMessage] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <span className="mt-2 flex flex-col items-end gap-1">
      <span className="flex flex-wrap items-center justify-end gap-3">
        {stalled ? (
          <button
            type="button"
            disabled={lock.pending}
            aria-busy={lock.busy === "continue" || undefined}
            onClick={() => lock.run("continue", async () => setMessage(await continueAnnouncement(id)))}
            className={outlineButtonClass}
          >
            Continue sending
          </button>
        ) : null}
        <ConfirmButton
          lock={lock}
          label="Stop"
          confirmLabel="Stop it"
          question="Stop sending? Customers not yet sent to won’t get it."
          onConfirm={async () => {
            const result = await stopAnnouncement(id);
            setMessage(result);
            return result;
          }}
        />
      </span>
      <FormMessage state={message} />
    </span>
  );
}
