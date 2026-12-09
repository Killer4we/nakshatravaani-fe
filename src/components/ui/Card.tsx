import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type CardVariant = "glass" | "elevated" | "hero";

const cardVariants: Record<CardVariant, string> = {
  glass: "glass-card",
  elevated: "bg-surface-elevated/90 border border-border-subtle backdrop-blur-xl",
  hero: "glass-card-hero glow-starlight",
};

export function GlassCard({
  variant = "glass",
  className,
  children,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("rounded-3xl p-6 transition-colors duration-300", cardVariants[variant], className)}
      {...props}
    >
      {children}
    </div>
  );
}
