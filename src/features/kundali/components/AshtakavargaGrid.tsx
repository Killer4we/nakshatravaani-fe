"use client";

import { useState } from "react";
import type {
  BavHouseRow,
  SavHouseRow,
} from "@/features/kundali/adapters/strength-adapter";
import { getPlanetGlyph } from "@/features/kundali/adapters/dasha-adapter";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";
import { cn } from "@/lib/utils";

function savIntensityClass(sav: number | null, savMax: number | null): string {
  if (sav === null || savMax === null || savMax <= 0) {
    return "border-border-subtle bg-surface/70";
  }
  const ratio = sav / savMax;
  if (ratio >= 0.75) return "border-gold/55 bg-gold/15";
  if (ratio >= 0.45) return "border-periwinkle/40 bg-periwinkle/10";
  return "border-border-subtle bg-surface/75";
}

export function AshtakavargaGrid({
  hasBav,
  bavPlanets,
  bavRows,
  hasSav,
  savRows,
  savTotal,
  savMax,
}: {
  hasBav: boolean;
  bavPlanets: string[];
  bavRows: BavHouseRow[];
  hasSav: boolean;
  savRows: SavHouseRow[];
  savTotal: number | null;
  savMax: number | null;
}) {
  const [selectedPlanetState, setSelectedPlanet] = useState<string>(
    bavPlanets[0] ?? "",
  );
  const selectedPlanet = bavPlanets.includes(selectedPlanetState)
    ? selectedPlanetState
    : (bavPlanets[0] ?? "");

  if (!hasBav && !hasSav) {
    return (
      <GlassCard>
        <h3 className="font-serif text-xl text-foreground">Ashtakavarga (BAV &amp; SAV)</h3>
        <p className="mt-2 text-sm text-muted">
          No Bhinna Ashtakavarga or Sarvashtakavarga data was supplied in this chart response.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Bhinna Ashtakavarga (BAV) */}
      <GlassCard className="space-y-5">
        <div>
          <Badge tone="gold">Bhinna Ashtakavarga</Badge>
          <h3 className="mt-2 font-serif text-2xl text-foreground">
            Planetary BAV Bindus
          </h3>
          <p className="mt-1 text-xs text-foreground-variant">
            Select a planet to inspect its exact backend bindu count across houses H1–H12.
          </p>
        </div>

        {!hasBav ? (
          <p className="text-sm text-muted">No BAV data available.</p>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="BAV Planet Selector"
              className="flex flex-wrap gap-2"
            >
              {bavPlanets.map((planet) => {
                const active = planet === selectedPlanet;
                return (
                  <button
                    key={planet}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedPlanet(planet)}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-gold/60 bg-gold text-on-gold"
                        : "border-border-subtle bg-surface text-foreground-variant hover:border-gold/35",
                    )}
                  >
                    <span className="mr-1" aria-hidden="true">
                      {getPlanetGlyph(planet)}
                    </span>
                    {planet}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {bavRows.map((row) => {
                const val = row.values[selectedPlanet] ?? null;
                return (
                  <div
                    key={row.houseKey}
                    title={`${row.houseKey} (${row.sign ?? "Sign unavailable"}): ${val ?? "—"} bindus for ${selectedPlanet}`}
                    className="rounded-2xl border border-border-subtle bg-surface/80 p-3"
                  >
                    <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                      <span>{row.houseKey}</span>
                      <span>{row.sign ?? "—"}</span>
                    </div>
                    <p className="mt-2 font-mono text-xl font-semibold text-gold tabular-nums">
                      {val !== null ? val : "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </GlassCard>

      {/* Sarvashtakavarga (SAV) */}
      <GlassCard className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <Badge tone="periwinkle">Sarvashtakavarga</Badge>
            <h3 className="mt-2 font-serif text-2xl text-foreground">
              Composite House Bindus (SAV)
            </h3>
            <p className="mt-1 text-xs text-foreground-variant">
              Exact house SAV values returned by the backend. Visual shading scales relative to the highest house count in this chart ({savMax ?? "—"}).
            </p>
          </div>
          {savTotal !== null ? (
            <div className="rounded-2xl border border-border-subtle bg-surface-elevated/70 px-3.5 py-2 text-right">
              <p className="text-[10px] uppercase tracking-[0.16em] text-muted">Sum</p>
              <p className="font-mono text-lg font-semibold text-periwinkle tabular-nums">
                {savTotal}
              </p>
            </div>
          ) : null}
        </div>

        {!hasSav ? (
          <p className="text-sm text-muted">No SAV values supplied.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {savRows.map((row) => (
              <div
                key={row.houseKey}
                className={cn(
                  "rounded-2xl border p-3 transition-colors",
                  savIntensityClass(row.sav, savMax),
                )}
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted">
                  <span>{row.houseKey}</span>
                  <span>{row.sign ?? "—"}</span>
                </div>
                <p className="mt-2 font-mono text-xl font-semibold text-foreground tabular-nums">
                  {row.sav !== null ? row.sav : "—"}
                </p>
                {row.savLabel ? (
                  <p className="mt-0.5 truncate text-[10px] text-foreground-variant">
                    {row.savLabel}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
