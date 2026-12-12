"use client";

import { ConfirmButton } from "../form-bits";
import { removeSubscriber } from "./actions";

export function RemoveSubscriber({ id, email }: { id: string; email: string }) {
  return <ConfirmButton label="Remove" confirmLabel="Remove" question={`Remove ${email}?`} onConfirm={() => removeSubscriber(id)} />;
}
