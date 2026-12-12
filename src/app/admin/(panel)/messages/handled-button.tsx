"use client";

import { useBusy } from "@/lib/use-busy";
import { setMessageHandled } from "./actions";
import { outlineButtonClass } from "../ui";

export function HandledButton({ id, handled }: { id: string; handled: boolean }) {
  const { pending, run } = useBusy();
  return (
    <button type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => run("handled", () => setMessageHandled(id, !handled))} className={outlineButtonClass}>
      {pending ? "Saving…" : handled ? "Back to inbox" : "Mark handled"}
    </button>
  );
}
