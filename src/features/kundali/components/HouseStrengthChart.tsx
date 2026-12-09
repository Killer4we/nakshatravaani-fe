"use client";

import type { SavHouseRow } from "@/features/kundali/adapters/strength-adapter";
import { getPlanetGlyph } from "@/features/kundali/adapters/dasha-adapter";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";

export function HouseStrengthChart({ houses }: { houses: SavHouseRow[] }) {
  if (houses.length === 0) {
    return (
      <GlassCard>
        <h3 className="font-serif text-xl text-foreground">Twelve-House Strength Grid</h3>
        <p className="mt-2 text-sm text-muted">
          No house-by-house strength telemetry was supplied for this chart.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="space-y-5">
      <div>
        <Badge tone="gold">Bhava Bala &amp; Occupancy</Badge>
        <h3 className="mt-2 font-serif text-2xl text-foreground">
          Twelve-House Overview
        </h3>
        <p className="mt-1 text-xs text-foreground-variant">
          Sign, lordship, occupying Grahas, net aspect balance, and exact backend house strength scores.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {houses.map((house) => (
          <div
            key={house.houseKey}
            className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface/80 p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-lg text-gold">
                  {house.houseKey} {house.sign ? `• ${house.sign}` : ""}
                </span>
                <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                  {house.strength !== null ? house.strength : "—"}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted">
                <span>Lord: {house.lord ?? "—"}</span>
                {house.label ? <span className="text-periwinkle">{house.label}</span> : null}
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {house.planets.length > 0 ? (
                  house.planets.map((planet) => (
                    <span
                      key={planet}
                      className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-elevated/80 px-2.5 py-0.5 text-[11px] text-foreground"
                    >
                      <span className="text-gold" aria-hidden="true">
                        {getPlanetGlyph(planet)}
                      </span>
                      {planet}
                    </span>
                  ))
                ) : (
                  <span className="text-[11px] italic text-muted">Unoccupied</span>
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border-subtle/70 pt-2 text-[11px] text-muted tabular-nums">
              <span>
                SAV: {house.sav !== null ? house.sav : "—"}
              </span>
              <span>
                Net aspect: {house.netAspect !== null ? house.netAspect : "—"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
