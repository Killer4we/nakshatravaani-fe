"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import type { PlanetStrengthItem } from "@/features/kundali/adapters/strength-adapter";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";
import { cn } from "@/lib/utils";

export function PlanetStrengthChart({
  items,
  hasPartialShadbalaOnly,
  componentKeys,
}: {
  items: PlanetStrengthItem[];
  hasPartialShadbalaOnly: boolean;
  componentKeys: string[];
}) {
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(
    items[0]?.planet ?? null,
  );

  if (items.length === 0) {
    return (
      <GlassCard>
        <h3 className="font-serif text-xl text-foreground">Planetary Strength & Shadbala</h3>
        <p className="mt-2 text-sm text-muted">
          No planetary strength metrics were supplied in this Kundali response.
        </p>
      </GlassCard>
    );
  }

  const maxStrength = Math.max(
    100,
    ...items.map((item) => (typeof item.strength === "number" ? item.strength : 0)),
  );
  const activeItem =
    items.find((item) => item.planet === selectedPlanet) ?? items[0] ?? null;

  return (
    <GlassCard className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Badge tone="periwinkle">Graha Bala Telemetry</Badge>
          <h3 className="mt-2 font-serif text-2xl text-foreground">
            Planetary Strengths &amp; Shadbala Components
          </h3>
          <p className="mt-1 text-xs text-foreground-variant">
            Exact backend strength values (scale 0–{maxStrength}) paired with the engine&apos;s classification labels.
            {hasPartialShadbalaOnly && componentKeys.length > 0
              ? ` Shadbala breakdown shows backend-supplied components only (${componentKeys.join(", ")}).`
              : ""}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {items.map((item) => {
            const widthPct =
              item.strength !== null
                ? Math.max(0, Math.min(100, (item.strength / maxStrength) * 100))
                : 0;
            const isSelected = activeItem?.planet === item.planet;
            return (
              <button
                key={item.planet}
                type="button"
                onClick={() => setSelectedPlanet(item.planet)}
                className={cn(
                  "w-full rounded-2xl border p-3.5 text-left transition-colors",
                  isSelected
                    ? "border-gold/50 bg-surface-elevated/85"
                    : "border-border-subtle bg-surface/70 hover:border-periwinkle/35",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base text-gold" aria-hidden="true">
                      {item.glyph}
                    </span>
                    <span className="font-serif text-base text-foreground">
                      {item.planet}
                    </span>
                    {item.house !== null || item.sign ? (
                      <span className="text-[11px] text-muted">
                        {item.house !== null ? `H${item.house}` : ""}
                        {item.house !== null && item.sign ? " • " : ""}
                        {item.sign ?? ""}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {item.label ? (
                      <span className="text-[11px] font-medium uppercase tracking-wider text-periwinkle">
                        {item.label}
                      </span>
                    ) : null}
                    <span className="font-mono text-sm font-semibold text-gold tabular-nums">
                      {item.strength !== null ? item.strength : "—"}
                    </span>
                  </div>
                </div>

                <div
                  className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-highest"
                  aria-hidden="true"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-periwinkle to-gold"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5">
          {activeItem ? (
            <div className="rounded-2xl border border-border-subtle bg-surface-elevated/60 p-5">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                    Component Inspection
                  </p>
                  <h4 className="mt-1 font-serif text-xl text-foreground">
                    <span className="mr-1.5 text-gold" aria-hidden="true">
                      {activeItem.glyph}
                    </span>
                    {activeItem.planet}
                  </h4>
                </div>
                <div className="text-right">
                  <p className="font-mono text-2xl text-gold tabular-nums">
                    {activeItem.strength !== null ? activeItem.strength : "—"}
                  </p>
                  {activeItem.label ? (
                    <p className="text-[11px] text-periwinkle">{activeItem.label}</p>
                  ) : null}
                </div>
              </div>

              {activeItem.shadbalaComponents.length === 0 ? (
                <p className="mt-4 text-xs text-muted">
                  No granular Shadbala component scores were provided for {activeItem.planet}.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {activeItem.shadbalaComponents.map((comp) => (
                    <div
                      key={comp.key}
                      className="rounded-xl border border-border-subtle bg-surface/75 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          {comp.label}
                          <span title={comp.description} className="text-muted">
                            <Info size={12} />
                          </span>
                        </span>
                        <span className="font-mono text-sm font-semibold text-periwinkle tabular-nums">
                          {comp.value}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-muted">
                        {comp.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </GlassCard>
  );
}
