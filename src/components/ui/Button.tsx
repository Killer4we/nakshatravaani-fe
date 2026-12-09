import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentPropsWithoutRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant =
  | "gold"
  | "primary"
  | "filled-periwinkle"
  | "outline-gold"
  | "ghost"
  | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const variantClasses: Record<ButtonVariant, string> = {
  gold: "bg-gold text-on-gold glow-gold hover:bg-gold-soft",
  primary:
    "bg-gradient-to-r from-periwinkle to-periwinkle-bright text-periwinkle-foreground glow-starlight hover:opacity-95",
  "filled-periwinkle":
    "bg-periwinkle text-periwinkle-foreground hover:bg-periwinkle-bright",
  "outline-gold":
    "border border-gold/40 bg-transparent text-foreground hover:border-gold hover:bg-gold/10",
  ghost:
    "border border-border-subtle bg-surface-highest/30 text-foreground-variant hover:border-periwinkle/30 hover:text-foreground",
  danger:
    "border border-error/30 bg-error-container/40 text-error hover:bg-error-container/60",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-[11px]",
  md: "px-6 py-3 text-xs",
  lg: "px-7 py-4 text-xs",
};

const baseClasses =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold uppercase tracking-[0.16em] transition-all duration-300 ease-in-out disabled:cursor-not-allowed disabled:opacity-50";

interface ButtonLinkProps extends ComponentPropsWithoutRef<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  variant = "outline-gold",
  size = "md",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(baseClasses, sizeClasses[size], variantClasses[variant], className)}
      {...props}
    />
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = "gold",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(baseClasses, sizeClasses[size], variantClasses[variant], className)}
      {...props}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : null}
      {children}
    </button>
  );
}
