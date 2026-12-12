"use client";

import { setCalled } from "./actions";
import { outlineButtonClass } from "../ui";
import { useBusy } from "@/lib/use-busy";

export function CalledButton({ id, called }: { id: string; called: boolean }) {
  const { pending, run } = useBusy();
  return (
    <button type="button" disabled={pending} aria-busy={pending || undefined} onClick={() => run("called", () => setCalled(id, !called))} className={outlineButtonClass}>
      {pending ? "Saving…" : called ? "Put back on the list" : "Mark called"}
    </button>
  );
}
