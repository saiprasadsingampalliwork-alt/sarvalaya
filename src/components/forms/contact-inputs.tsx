"use client";

import { useEffect, useState } from "react";
import { suggestEmail } from "@/lib/email-suggest";
import { localDigits, typedMobile } from "@/lib/phone";

/**
 * A mobile number field with "+91" shown in front: customers type the 10 digits only. Pasting
 * "+91 98765 43210" or "098765 43210" keeps just the 10 digits.
 */
export function MobileInput({
  id,
  name,
  defaultValue,
  invalid,
  describedBy,
}: {
  id: string;
  name: string;
  defaultValue?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <span className="field flex min-h-12 items-stretch">
      <span className="flex items-center border-r border-cream/20 px-3 text-base text-cream/65 select-none" aria-hidden="true">
        +91
      </span>
      <input
        id={id}
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="98765 43210"
        required
        defaultValue={defaultValue ? typedMobile(defaultValue) : undefined}
        onBeforeInput={(event) => {
          // A digit typed into a full number is refused, rather than pushing the last digit off.
          const input = event.currentTarget;
          const typed = (event.nativeEvent as InputEvent).data ?? "";
          const nothingSelected = input.selectionStart === input.selectionEnd;
          if (/^\d$/.test(typed) && nothingSelected && localDigits(input.value).length >= 10) event.preventDefault();
        }}
        onChange={(event) => {
          // Spaces, dashes and a pasted +91 or leading 0 are tidied away, keeping the caret in place.
          const input = event.currentTarget;
          const raw = input.value;
          const cleaned = typedMobile(raw);
          if (cleaned === raw) return;
          const allDigits = raw.replace(/\D/g, "");
          const prefix = allDigits.length - localDigits(raw).length;
          const before = raw.slice(0, input.selectionStart ?? raw.length).replace(/\D/g, "").length;
          input.value = cleaned;
          const caret = Math.min(Math.max(before - prefix, 0), cleaned.length);
          input.setSelectionRange(caret, caret);
        }}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
        className="w-full min-w-0 bg-transparent px-3 text-base tracking-[0.04em] text-cream placeholder:text-cream/45 focus:outline-none"
      />
    </span>
  );
}

/**
 * Under an email field: after the customer leaves it, suggests a fix for a likely typo in the
 * provider ("Did you mean name@gmail.com?") with a button to use it.
 */
export function EmailSuggestion({ inputId }: { inputId: string }) {
  const [suggestion, setSuggestion] = useState<string | null>(null);

  useEffect(() => {
    const input = document.getElementById(inputId);
    if (!(input instanceof HTMLInputElement)) return;
    const check = () => setSuggestion(suggestEmail(input.value));
    const clear = () => setSuggestion(null);
    input.addEventListener("blur", check);
    input.addEventListener("input", clear);
    // A value kept after a failed submit is checked straight away.
    if (input.value) check();
    return () => {
      input.removeEventListener("blur", check);
      input.removeEventListener("input", clear);
    };
  }, [inputId]);

  if (!suggestion) return null;
  return (
    <p role="status" className="text-sm text-cream/85">
      Did you mean <span className="font-semibold text-cream">{suggestion}</span>?{" "}
      <button
        type="button"
        onClick={() => {
          const input = document.getElementById(inputId);
          if (input instanceof HTMLInputElement) {
            input.value = suggestion;
            input.focus();
          }
          setSuggestion(null);
        }}
        className="text-gold underline underline-offset-4 hover:text-cream"
      >
        Use it
      </button>
    </p>
  );
}
