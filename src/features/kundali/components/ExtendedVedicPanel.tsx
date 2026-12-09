"use client";

import { useState } from "react";
import { adaptExtendedVedic } from "@/features/kundali/adapters/kundali-adapter";
import { KarakaCards } from "@/features/kundali/components/KarakaCards";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";
import { cn } from "@/lib/utils";

type ExtendedTab =
  | "karakas"
  | "special_lagnas"
  | "upagrahas"
  | "avasthas"
  | "bhrigu_bindu"
  | "argala"
  | "kp";

function formatDeg(val: number | null): string {
  return val !== null ? `${val.toFixed(2)}°` : "—";
}

export function ExtendedVedicPanel({ rawKundali }: { rawKundali: unknown }) {
  const data = adaptExtendedVedic(rawKundali);
  const [activeTab, setActiveTab] = useState<ExtendedTab>("karakas");

  const tabs: Array<{ id: ExtendedTab; label: string; available: boolean }> = [
    { id: "karakas", label: "Jaimini Karakas", available: data.karakas.length > 0 },
    { id: "special_lagnas", label: "Special Lagnas", available: data.specialLagnas.available },
    { id: "upagrahas", label: "Upagrahas", available: data.upagrahas.available },
    { id: "avasthas", label: "Avasthas", available: data.avasthas.available },
    { id: "bhrigu_bindu", label: "Bhrigu Bindu", available: data.bhriguBindu.available },
    { id: "argala", label: "Argala", available: data.argala.available },
    { id: "kp", label: "KP System", available: data.kp.available },
  ];

  return (
    <GlassCard className="space-y-6">
      <div>
        <Badge tone="periwinkle">Extended Vedic Intelligence</Badge>
        <h3 className="mt-2 font-serif text-2xl text-foreground">
          Jaimini, Upagraha, Avastha, Argala &amp; KP Modules
        </h3>
        <p className="mt-1 text-xs text-foreground-variant">
          Secondary astrological telemetry organized into focused modules. Only backend-calculated fields are rendered.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Extended Vedic Sections"
        className="flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-gold/60 bg-gold/15 text-gold"
                  : tab.available
                    ? "border-border-subtle bg-surface text-foreground-variant hover:text-foreground"
                    : "border-border-subtle/50 bg-surface/40 text-muted",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "karakas" ? <KarakaCards karakas={data.karakas} /> : null}

      {activeTab === "special_lagnas" ? (
        !data.specialLagnas.available ? (
          <p className="text-sm text-muted">Special Lagnas are not available in this payload.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.specialLagnas.items.map((item) => (
              <div
                key={item.code}
                className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="neutral">{item.code}</Badge>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {formatDeg(item.degreeInSign)}
                  </span>
                </div>
                <h4 className="mt-2.5 font-serif text-lg text-foreground">{item.name}</h4>
                <p className="mt-1 text-sm font-semibold text-gold">{item.sign ?? "—"}</p>
                {item.description ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted">{item.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : null}

      {activeTab === "upagrahas" ? (
        !data.upagrahas.available ? (
          <p className="text-sm text-muted">Upagraha positions are not available in this payload.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.upagrahas.items.map((item) => (
              <div
                key={item.key}
                className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif text-lg text-foreground">{item.name}</h4>
                  <span className="font-mono text-xs text-muted tabular-nums">
                    {formatDeg(item.degreeInSign)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-periwinkle">
                  {item.sign ?? "—"}
                  {item.house !== null ? ` • House ${item.house}` : ""}
                </p>
                {item.description ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted">{item.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : null}

      {activeTab === "avasthas" ? (
        !data.avasthas.available ? (
          <p className="text-sm text-muted">Planetary Avasthas are not available in this payload.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.avasthas.items.map((item) => (
              <div
                key={item.planet}
                className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-serif text-lg text-foreground">
                    <span className="mr-1.5 text-gold" aria-hidden="true">
                      {item.glyph}
                    </span>
                    {item.planet}
                  </h4>
                  {item.compositeEffectiveness !== null ? (
                    <span className="font-mono text-xs font-semibold text-gold tabular-nums">
                      {item.compositeEffectiveness}%
                    </span>
                  ) : null}
                </div>
                {item.overallState ? (
                  <p className="mt-1 text-xs font-medium text-periwinkle">
                    {item.overallState}
                  </p>
                ) : null}
                <dl className="mt-3 space-y-1.5 text-xs">
                  {(
                    [
                      ["Balaadi", item.balaadi],
                      ["Jagradaadi", item.jagradaadi],
                      ["Deeptaadi", item.deeptaadi],
                      ["Lajjitaadi", item.lajjitaadi],
                    ] as const
                  ).map(([label, sub]) =>
                    sub ? (
                      <div key={label} className="flex items-center justify-between gap-2">
                        <dt className="text-muted">{label}</dt>
                        <dd className="text-right text-foreground-variant">
                          {sub.state ?? "—"}
                        </dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              </div>
            ))}
          </div>
        )
      ) : null}

      {activeTab === "bhrigu_bindu" ? (
        !data.bhriguBindu.available ? (
          <p className="text-sm text-muted">Bhrigu Bindu telemetry is not available in this payload.</p>
        ) : (
          <div className="space-y-4 rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
                  Moon–Rahu Sensitive Midpoint
                </p>
                <h4 className="mt-1 font-serif text-2xl text-gold">
                  {data.bhriguBindu.sign ?? "—"}{" "}
                  {data.bhriguBindu.degreeInSign !== null
                    ? `${data.bhriguBindu.degreeInSign.toFixed(2)}°`
                    : ""}
                </h4>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.bhriguBindu.house !== null ? (
                  <Badge tone="periwinkle">House {data.bhriguBindu.house}</Badge>
                ) : null}
                {data.bhriguBindu.signLord ? (
                  <Badge tone="neutral">Lord: {data.bhriguBindu.signLord}</Badge>
                ) : null}
                {data.bhriguBindu.nakshatra ? (
                  <Badge tone="neutral">Nakshatra: {data.bhriguBindu.nakshatra}</Badge>
                ) : null}
              </div>
            </div>
            {data.bhriguBindu.houseTheme ? (
              <p className="text-xs text-muted">
                Focus themes: <span className="text-foreground-variant">{data.bhriguBindu.houseTheme}</span>
              </p>
            ) : null}
            {data.bhriguBindu.interpretation ? (
              <p className="text-sm leading-relaxed text-foreground">
                {data.bhriguBindu.interpretation}
              </p>
            ) : null}
            {data.bhriguBindu.transitSensitivity ? (
              <p className="text-xs text-periwinkle">{data.bhriguBindu.transitSensitivity}</p>
            ) : null}
          </div>
        )
      ) : null}

      {activeTab === "argala" ? (
        !data.argala.available ? (
          <p className="text-sm text-muted">Argala planetary intervention data is not available.</p>
        ) : (
          <div className="space-y-4">
            {data.argala.interpretation ? (
              <p className="rounded-2xl border border-border-subtle bg-surface/75 p-4 text-sm text-foreground-variant">
                {data.argala.interpretation}
              </p>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.argala.houses.map((h) => (
                <div
                  key={h.houseKey}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-lg text-gold">{h.houseKey}</span>
                    <span className="font-mono text-xs text-foreground tabular-nums">
                      Net: {h.netScore !== null ? h.netScore : "—"}
                    </span>
                  </div>
                  {h.label ? <p className="mt-1 text-xs text-periwinkle">{h.label}</p> : null}
                  {h.interventions.length === 0 ? (
                    <p className="mt-2 text-[11px] text-muted">No active interventions.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5 text-[11px] text-foreground-variant">
                      {h.interventions.map((iv, idx) => (
                        <li key={idx} className="rounded-lg bg-surface-lowest/70 p-2">
                          <span className="font-semibold text-foreground">
                            {iv.fromHouse !== null ? `H${iv.fromHouse}` : "Argala"}
                            {iv.givingPlanets.length > 0
                              ? ` (${iv.givingPlanets.join(", ")})`
                              : ""}
                          </span>
                          {iv.obstructHouse !== null || iv.obstructPlanets.length > 0 ? (
                            <span className="block text-muted">
                              Virodhargala: {iv.obstructHouse !== null ? `H${iv.obstructHouse}` : ""}{" "}
                              {iv.obstructPlanets.length > 0
                                ? iv.obstructPlanets.join(", ")
                                : "None"}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      ) : null}

      {activeTab === "kp" ? (
        !data.kp.available ? (
          <p className="text-sm text-muted">KP System metadata is not available in this payload.</p>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>Available KP modules ({data.kp.sourceKey}):</span>
              {data.kp.availableSubsections.map((sub) => (
                <Badge key={sub} tone="neutral">
                  {sub}
                </Badge>
              ))}
            </div>

            {data.kp.rulingPlanets ? (
              <div className="rounded-2xl border border-border-subtle bg-surface/80 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                  KP Ruling Planets
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  <div>
                    <span className="text-muted">Day Lord</span>
                    <p className="font-semibold text-foreground">{data.kp.rulingPlanets.dayLord ?? "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted">Moon Star</span>
                    <p className="font-semibold text-foreground">{data.kp.rulingPlanets.moonStarLord ?? "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted">Moon Sub</span>
                    <p className="font-semibold text-foreground">{data.kp.rulingPlanets.moonSubLord ?? "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted">Asc Star</span>
                    <p className="font-semibold text-foreground">{data.kp.rulingPlanets.ascStarLord ?? "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted">Asc Sub</span>
                    <p className="font-semibold text-foreground">{data.kp.rulingPlanets.ascSubLord ?? "—"}</p>
                  </div>
                  <div>
                    <span className="text-muted">Strongest</span>
                    <p className="font-semibold text-gold">{data.kp.rulingPlanets.strongest ?? "—"}</p>
                  </div>
                </div>
              </div>
            ) : null}

            {data.kp.planets.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface/75 p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
                  Planetary Sub-Lords &amp; Significators
                </p>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle text-[10px] uppercase tracking-wider text-muted">
                      <th className="py-2 pr-3">Planet</th>
                      <th className="py-2 pr-3">Sign</th>
                      <th className="py-2 pr-3">Star Lord</th>
                      <th className="py-2 pr-3">Sub Lord</th>
                      <th className="py-2 pr-3">Sub-Sub Lord</th>
                      <th className="py-2">Signifies Houses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/60">
                    {data.kp.planets.map((p) => {
                      const sig = data.kp.significators.find((s) => s.planet === p.planet);
                      return (
                        <tr key={p.planet}>
                          <td className="py-2 pr-3 font-medium text-foreground">
                            <span className="mr-1 text-gold" aria-hidden="true">
                              {p.glyph}
                            </span>
                            {p.planet}
                          </td>
                          <td className="py-2 pr-3 text-foreground-variant">{p.sign ?? "—"}</td>
                          <td className="py-2 pr-3 text-foreground-variant">{p.starLord ?? "—"}</td>
                          <td className="py-2 pr-3 text-gold">{p.subLord ?? "—"}</td>
                          <td className="py-2 pr-3 text-periwinkle">{p.subSubLord ?? "—"}</td>
                          <td className="py-2 font-mono text-foreground-variant">
                            {sig && sig.significatorHouses.length > 0
                              ? sig.significatorHouses.join(", ")
                              : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : null}

            {data.kp.cusps.length > 0 ? (
              <div className="overflow-x-auto rounded-2xl border border-border-subtle bg-surface/75 p-4">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                  Cuspal Sub-Lords (H1–H12)
                </p>
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle text-[10px] uppercase tracking-wider text-muted">
                      <th className="py-2 pr-3">Cusp</th>
                      <th className="py-2 pr-3">Sign</th>
                      <th className="py-2 pr-3">Nakshatra</th>
                      <th className="py-2 pr-3">Star Lord</th>
                      <th className="py-2 pr-3">Sub Lord</th>
                      <th className="py-2">Sub-Sub Lord</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle/60">
                    {data.kp.cusps.map((c) => (
                      <tr key={c.houseKey}>
                        <td className="py-2 pr-3 font-medium text-gold">{c.houseKey}</td>
                        <td className="py-2 pr-3 text-foreground-variant">{c.sign ?? "—"}</td>
                        <td className="py-2 pr-3 text-foreground-variant">{c.nakshatra ?? "—"}</td>
                        <td className="py-2 pr-3 text-foreground-variant">{c.starLord ?? "—"}</td>
                        <td className="py-2 pr-3 text-periwinkle">{c.subLord ?? "—"}</td>
                        <td className="py-2 text-foreground-variant">{c.subSubLord ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        )
      ) : null}
    </GlassCard>
  );
}
