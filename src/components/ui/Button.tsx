import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "outline-gold" | "filled-periwinkle" | "ghost";

const variantClasses: Record<Variant, string> = {
  "outline-gold":
    "border border-gold/40 text-foreground hover:border-gold hover:bg-gold/10",
  "filled-periwinkle": "bg-periwinkle text-periwinkle-foreground hover:opacity-90",
  ghost: "text-gold hover:text-gold-soft",
};

const baseClasses =
  "inline-flex items-center justify-center gap-2 rounded-full text-xs font-semibold uppercase tracking-widest transition-colors";

const sizeClasses = "px-6 py-3";

interface ButtonLinkProps extends ComponentPropsWithoutRef<typeof Link> {
  variant?: Variant;
}

export function ButtonLink({
  variant = "outline-gold",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(baseClasses, sizeClasses, variantClasses[variant], className)}
      {...props}
    />
  );
}
