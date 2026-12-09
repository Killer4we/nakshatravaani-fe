"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Clock, Layers, ListTree } from "lucide-react";
import {
  adaptVimshottariDasha,
  type AntardashaNode,
  type DashaPeriodStatus,
  type MahadashaNode,
} from "@/features/kundali/adapters/dasha-adapter";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";
import { cn } from "@/lib/utils";

function statusTone(status: DashaPeriodStatus): "gold" | "periwinkle" | "neutral" {
  if (status === "current") return "gold";
  if (status === "future") return "periwinkle";
  return "neutral";
}

function statusLabel(status: DashaPeriodStatus): string {
  if (status === "current") return "Current";
  if (status === "completed") return "Completed";
  if (status === "future") return "Upcoming";
  return "Unscheduled";
}

function formatDateSpan(start: string | null, end: string | null): string {
  if (!start && !end) return "Dates unavailable";
  return `${start ?? "?"} -> ${end ?? "?"}`;
}

export function DashaTimeline({
  rawKundali,
  kundaliId,
}: {
  rawKundali: unknown;
  kundaliId: string;
}) {
  const dasha = adaptVimshottariDasha(rawKundali);
  const [viewMode, setViewMode] = useState<"tree" | "compact">("tree");

  const defaultCurrentMaha =
    dasha.mahadashas.find((m) => m.status === "current")?.planet ??
    dasha.mahadashas[0]?.planet ??
    null;

  const [expandedMahaState, setExpandedMahaState] = useState<{
    forKundali: string;
    planet: string | null;
  }>({
    forKundali: kundaliId,
    planet: defaultCurrentMaha,
  });

  const expandedMaha =
    expandedMahaState.forKundali === kundaliId
      ? expandedMahaState.planet
      : defaultCurrentMaha;

  const [expandedAntarKey, setExpandedAntarKey] = useState<string | null>(() => {
    const activeMaha = dasha.mahadashas.find((m) => m.status === "current");
    const activeAntar = activeMaha?.antardashas.find((a) => a.status === "current");
    return activeMaha && activeAntar
      ? `${activeMaha.planet}::${activeAntar.planet}::${activeAntar.start ?? ""}`
      : null;
  });

  if (!dasha.available) {
    return (
      <GlassCard>
        <div className="flex items-start gap-3">
          <Clock size={18} className="mt-1 shrink-0 text-gold" />
          <div>
            <h3 className="font-serif text-xl text-foreground">Vimshottari Dasha Timeline</h3>
            <p className="mt-2 text-sm text-muted">
              No Vimshottari Mahadasha sequence was supplied in this chart payload.
            </p>
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-6">
      <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Badge tone="gold">Vimshottari 120-Year Cycle</Badge>
            <h3 className="mt-3 font-serif text-2xl text-foreground">
              Planetary Dasha Timeline
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-foreground-variant">
              {dasha.currentMahadasha ? (
                <>
                  Active period:{" "}
                  <span className="font-semibold text-gold">
                    {dasha.currentMahadasha}
                    {dasha.currentAntardasha ? ` / ${dasha.currentAntardasha}` : ""}
                    {dasha.currentPratyantardasha ? ` / ${dasha.currentPratyantardasha}` : ""}
                  </span>{" "}
                  (UTC reference: {dasha.referenceDateIso})
                </>
              ) : (
                `Chronological planetary periods (UTC reference: ${dasha.referenceDateIso}).`
              )}
            </p>
          </div>

          <div
            role="group"
            aria-label="Dasha view mode"
            className="inline-flex rounded-full border border-border-subtle bg-surface p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode("tree")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                viewMode === "tree"
                  ? "bg-gold text-on-gold"
                  : "text-muted hover:text-foreground",
              )}
            >
              <ListTree size={13} /> Detailed Tree
            </button>
            <button
              type="button"
              onClick={() => setViewMode("compact")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors",
                viewMode === "compact"
                  ? "bg-gold text-on-gold"
                  : "text-muted hover:text-foreground",
              )}
            >
              <Layers size={13} /> Compact Strip
            </button>
          </div>
        </div>

        <p className="mt-4 text-[11px] text-muted">{dasha.timezonePolicy}</p>
      </GlassCard>

      {viewMode === "compact" ? (
        <GlassCard className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-serif text-lg text-foreground">Mahadasha Sequence</h4>
            <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
              Select a period to inspect Antardashas
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {dasha.mahadashas.map((maha) => {
              const selected = expandedMaha === maha.planet;
              return (
                <button
                  key={`${maha.planet}-${maha.start ?? "na"}`}
                  type="button"
                  onClick={() =>
                    setExpandedMahaState({ forKundali: kundaliId, planet: maha.planet })
                  }
                  className={cn(
                    "min-w-[175px] shrink-0 rounded-2xl border p-4 text-left transition-colors",
                    selected
                      ? "border-gold/60 bg-gold/10"
                      : maha.status === "current"
                        ? "border-gold/30 bg-surface-elevated/80"
                        : "border-border-subtle bg-surface/80 hover:border-periwinkle/35",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-lg text-foreground">
                      <span className="mr-1.5 text-gold" aria-hidden="true">
                        {maha.glyph}
                      </span>
                      {maha.planet}
                    </span>
                    <Badge tone={statusTone(maha.status)}>{statusLabel(maha.status)}</Badge>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-foreground-variant tabular-nums">
                    {formatDateSpan(maha.start, maha.end)}
                  </p>
                  {maha.years !== null ? (
                    <p className="mt-1 text-[11px] text-muted tabular-nums">
                      {maha.years.toFixed(2)} yrs
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>

          {expandedMaha ? (
            <CompactAntardashaList
              maha={dasha.mahadashas.find((m) => m.planet === expandedMaha) ?? null}
            />
          ) : null}
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {dasha.mahadashas.map((maha) => {
            const isOpen = expandedMaha === maha.planet;
            return (
              <GlassCard
                key={`${maha.planet}-${maha.start ?? "na"}`}
                className={cn(
                  "rounded-2xl p-4 sm:p-5",
                  maha.status === "current" && "border-gold/45 bg-surface-elevated/85",
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setExpandedMahaState({
                      forKundali: kundaliId,
                      planet: isOpen ? null : maha.planet,
                    })
                  }
                  className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    {isOpen ? (
                      <ChevronDown size={16} className="shrink-0 text-gold" />
                    ) : (
                      <ChevronRight size={16} className="shrink-0 text-muted" />
                    )}
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-highest/80 text-lg text-gold"
                      aria-hidden="true"
                    >
                      {maha.glyph}
                    </span>
                    <div>
                      <p className="font-serif text-lg text-foreground">
                        {maha.planet} Mahadasha
                      </p>
                      <p className="font-mono text-xs text-foreground-variant tabular-nums">
                        {formatDateSpan(maha.start, maha.end)}
                        {maha.years !== null ? ` • ${maha.years.toFixed(2)} yrs` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge tone={statusTone(maha.status)}>{statusLabel(maha.status)}</Badge>
                    <span className="text-[11px] text-muted tabular-nums">
                      {maha.antardashas.length} AD
                    </span>
                  </div>
                </button>

                {isOpen ? (
                  <div className="mt-4 space-y-2 border-t border-border-subtle pt-4 pl-2 sm:pl-6">
                    {maha.antardashas.length === 0 ? (
                      <p className="text-xs text-muted">
                        No Antardasha periods were supplied for this Mahadasha.
                      </p>
                    ) : (
                      maha.antardashas.map((antar) => {
                        const antarKey = `${maha.planet}::${antar.planet}::${antar.start ?? ""}`;
                        const isAntarOpen = expandedAntarKey === antarKey;
                        return (
                          <AntardashaTreeRow
                            key={antarKey}
                            antar={antar}
                            mahaPlanet={maha.planet}
                            isOpen={isAntarOpen}
                            onToggle={() =>
                              setExpandedAntarKey(isAntarOpen ? null : antarKey)
                            }
                          />
                        );
                      })
                    )}
                  </div>
                ) : null}
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AntardashaTreeRow({
  antar,
  mahaPlanet,
  isOpen,
  onToggle,
}: {
  antar: AntardashaNode;
  mahaPlanet: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-3.5",
        antar.status === "current"
          ? "border-gold/40 bg-gold/10"
          : "border-border-subtle bg-surface/75",
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2.5">
          {isOpen ? (
            <ChevronDown size={14} className="shrink-0 text-gold" />
          ) : (
            <ChevronRight size={14} className="shrink-0 text-muted" />
          )}
          <span className="text-sm font-medium text-foreground">
            <span className="mr-1.5 text-periwinkle" aria-hidden="true">
              {antar.glyph}
            </span>
            {mahaPlanet} / {antar.planet} Antardasha
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-foreground-variant tabular-nums">
            {formatDateSpan(antar.start, antar.end)}
          </span>
          <Badge tone={statusTone(antar.status)}>{statusLabel(antar.status)}</Badge>
        </div>
      </button>

      {isOpen ? (
        <div className="mt-3 border-t border-border-subtle/70 pt-3 pl-4">
          {antar.pratyantardashas.length === 0 ? (
            <p className="text-xs text-muted">
              No Pratyantardasha sub-periods were supplied by the backend for this Antardasha.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {antar.pratyantardashas.map((pd) => (
                <div
                  key={`${pd.planet}-${pd.start ?? "na"}`}
                  className={cn(
                    "rounded-xl border px-3 py-2.5",
                    pd.status === "current"
                      ? "border-gold/50 bg-gold/15"
                      : "border-border-subtle bg-surface-lowest/70",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      <span className="mr-1 text-gold" aria-hidden="true">
                        {pd.glyph}
                      </span>
                      {pd.planet} PD
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-muted">
                      {statusLabel(pd.status)}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-foreground-variant tabular-nums">
                    {formatDateSpan(pd.start, pd.end)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

function CompactAntardashaList({ maha }: { maha: MahadashaNode | null }) {
  if (!maha) return null;
  return (
    <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface/75 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-serif text-base text-foreground">
          {maha.planet} Mahadasha • Antardasha Windows
        </p>
        <span className="font-mono text-xs text-muted tabular-nums">
          {formatDateSpan(maha.start, maha.end)}
        </span>
      </div>
      {maha.antardashas.length === 0 ? (
        <p className="text-xs text-muted">No Antardasha windows supplied.</p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-3">
          {maha.antardashas.map((ad) => (
            <div
              key={`${ad.planet}-${ad.start ?? "na"}`}
              className={cn(
                "rounded-xl border px-3 py-2",
                ad.status === "current"
                  ? "border-gold/45 bg-gold/10"
                  : "border-border-subtle bg-surface-lowest/70",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground">
                  <span className="mr-1 text-periwinkle" aria-hidden="true">
                    {ad.glyph}
                  </span>
                  {ad.planet}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-muted">
                  {statusLabel(ad.status)}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-foreground-variant tabular-nums">
                {formatDateSpan(ad.start, ad.end)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
