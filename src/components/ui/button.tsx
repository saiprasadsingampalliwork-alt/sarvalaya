import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "outline";

type CommonProps = {
  variant?: Variant;
  className?: string;
  children: ReactNode;
  /** The button's action is running: it can't be pressed again and shows a turning ring. */
  busy?: boolean;
};

type ButtonAsButton = CommonProps &
  Omit<ComponentPropsWithoutRef<"button">, "className" | "children"> & {
    href?: undefined;
  };

type ButtonAsLink = CommonProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "className" | "children"> & {
    href: ComponentPropsWithoutRef<typeof Link>["href"];
  };

function buttonClass(variant: Variant, className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center rounded-[2px] px-7 text-center text-base tracking-[0.05em] motion-safe:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60",
    variant === "primary"
      ? "brand-fill border border-saffron bg-saffron font-semibold text-on-saffron hover:border-gold hover:bg-gold hover:text-ground"
      : "border border-gold bg-transparent font-normal text-gold hover:bg-gold hover:text-ground",
    className,
  );
}

export function Button({ variant = "primary", className, children, busy, ...rest }: ButtonAsButton | ButtonAsLink) {
  const classes = buttonClass(variant, className);

  if ("href" in rest && rest.href !== undefined) {
    return (
      <Link className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  const { disabled, ...buttonProps } = rest as ComponentPropsWithoutRef<"button">;
  return (
    <button type="button" className={classes} {...buttonProps} disabled={disabled || busy} aria-busy={busy || undefined}>
      {children}
    </button>
  );
}
