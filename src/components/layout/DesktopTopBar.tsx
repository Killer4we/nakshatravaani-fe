"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useKundali } from "@/contexts/KundaliContext";
import { cn } from "@/lib/utils";

export function DesktopTopBar({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  const { user } = useAuth();
  const { activeKundali } = useKundali();

  return (
    <div
      className={cn(
        "sticky top-0 z-30 border-b border-border-subtle bg-background/75 backdrop-blur-xl",
        className,
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5 lg:px-10">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted">
            The Celestial Observer
          </p>
          <h1 className="truncate font-serif text-2xl text-foreground">{title}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {user ? (
            activeKundali ? (
              <Link
                href="/kundali"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-gold/25 bg-surface px-4 py-2 text-xs text-foreground transition-colors hover:border-gold/50"
              >
                <Sparkles size={13} className="shrink-0 text-gold" />
                <span className="font-medium text-foreground">{activeKundali.name}</span>
                {activeKundali.lagna ? (
                  <span className="text-muted">• {activeKundali.lagna} Lagna</span>
                ) : null}
              </Link>
            ) : (
              <Link
                href="/kundali"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs text-periwinkle transition-colors hover:border-gold/40 hover:text-gold"
              >
                <Sparkles size={13} className="shrink-0" />
                Create Kundali
              </Link>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
