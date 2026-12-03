import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CommonProps = {
  selected?: boolean;
  className?: string;
  children: ReactNode;
};

type ChipAsButton = CommonProps &
  Omit<ComponentPropsWithoutRef<"button">, "className" | "children"> & {
    href?: undefined;
  };

type ChipAsLink = CommonProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "className" | "children"> & {
    href: ComponentPropsWithoutRef<typeof Link>["href"];
  };

function chipClass(selected: boolean | undefined, className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm tracking-wide",
    selected
      ? "border-gold bg-gold font-semibold text-ground"
      : "border-gold bg-transparent font-medium text-cream hover:bg-gold hover:text-ground",
    className,
  );
}

export function Chip({ selected, className, children, ...rest }: ChipAsButton | ChipAsLink) {
  const classes = chipClass(selected, className);

  if ("href" in rest && rest.href !== undefined) {
    return (
      <Link className={classes} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  );
}
