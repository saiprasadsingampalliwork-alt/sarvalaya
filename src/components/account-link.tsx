import Link from "next/link";
import { cn } from "@/lib/cn";

/** A head-and-shoulders outline, in the same line style as the header's other icons. */
export function PersonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20.2c.9-3.9 3.9-6 7.5-6s6.6 2.1 7.5 6" />
    </svg>
  );
}

/**
 * The account icon in the header. It always goes to /account, which shows the account when
 * signed in and the sign-in page otherwise, so the header needn't know who is signed in.
 */
export function AccountLink() {
  return (
    <Link href="/account" className="inline-flex size-11 items-center justify-center text-gold hover:text-cream" aria-label="My account">
      <PersonIcon className="size-[22px]" />
    </Link>
  );
}

/** "My account" for the phone menu. */
export function AccountMenuLink({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  return (
    <Link href="/account" onClick={onNavigate} className={cn("flex min-h-11 items-center gap-3 text-cream hover:text-gold", className)}>
      <PersonIcon className="size-5 text-gold" />
      My account
    </Link>
  );
}
