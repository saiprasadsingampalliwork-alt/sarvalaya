"use client";

import { useTransition } from "react";
import { cn } from "@/lib/cn";
import { signOut } from "../auth-actions";
import { outlineButtonClass } from "./ui";

/**
 * Signs out, then loads the sign-in page as a fresh page rather than moving within the app, so the
 * browser keeps no hidden copy of the panel (names, orders) for the next person on a shared computer.
 */
export function SignOutButton({ variant = "plain", className }: { variant?: "plain" | "outline"; className?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={() =>
        startTransition(async () => {
          await signOut();
          window.location.replace("/admin/sign-in");
        })
      }
      className={cn(variant === "outline" ? outlineButtonClass : "inline-flex items-center", className)}
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
