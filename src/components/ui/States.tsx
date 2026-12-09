import type { ReactNode } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassCard } from "./Card";

type BadgeTone = "gold" | "periwinkle" | "neutral" | "danger";

const badgeTones: Record<BadgeTone, string> = {
  gold: "bg-gold/15 text-gold border-gold/25",
  periwinkle: "bg-periwinkle/15 text-periwinkle border-periwinkle/25",
  neutral: "bg-surface-highest/70 text-foreground-variant border-border-subtle",
  danger: "bg-error-container/50 text-error border-error/30",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em]",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function LoadingState({
  label = "Aligning celestial data...",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <GlassCard className={cn("flex items-center justify-center gap-3 py-12 text-sm text-muted", className)}>
      <Loader2 size={18} className="animate-spin text-gold" />
      <span>{label}</span>
    </GlassCard>
  );
}

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <GlassCard variant="hero" className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold">
        <Sparkles size={22} />
      </span>
      <h3 className="font-serif text-xl text-foreground sm:text-2xl">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-foreground-variant">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </GlassCard>
  );
}

export function ErrorBanner({
  message,
  action,
  className,
}: {
  message: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/30 bg-error-container/40 px-5 py-4 text-sm text-error",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={18} className="mt-0.5 shrink-0" />
        <span>{message}</span>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
