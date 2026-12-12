"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "./button";

/** A submit button for forms without their own state: busy (and locked) while the form sends. */
export function SubmitButton({ children, busyText, variant, className }: { children: ReactNode; busyText?: ReactNode; variant?: "primary" | "outline"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className={className} busy={pending}>
      {pending && busyText ? busyText : children}
    </Button>
  );
}
