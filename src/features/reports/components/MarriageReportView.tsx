"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, HeartHandshake, Shield } from "lucide-react";
import { adaptMarriageReport } from "@/features/reports/adapters/report-adapter";
import { UnknownSectionsFallback } from "@/features/reports/components/UnknownSectionsFallback";
import { Badge } from "@/components/ui/States";

export function MarriageReportView({ payload }: { payload: Record<string, unknown> }) {
  const report = adaptMarriageReport(payload);
  const [openModuleKey, setOpenModuleKey] = useState<string | null>(null);

  const scorePct =
    report.score !== null && report.maxScore > 0
      ? Math.max(0, Math.min(100, (report.score / report.maxScore) * 100))
      : 0;
  const ringRadius = 54;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - scorePct / 100);

  return (
    <div className="space-y-7">
      {/* Stitch-inspired Orbit Alignment Hero */}
      <div className="grid items-center gap-6 rounded-3xl border border-gold/25 bg-surface/80 p-6 md:grid-cols-12">
        <div className="flex flex-col items-center justify-center md:col-span-4">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 132 132">
              <circle
                cx="66"
                cy="66"
                r={ringRadius}
                fill="none"
                stroke="rgba(188,199,222,0.14)"
                strokeWidth="5"
              />
              <circle
                cx="66"
                cy="66"
                r={ringRadius}
                fill="none"
                stroke="#e1c296"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-serif text-3xl text-foreground tabular-nums">
                {report.score !== null ? report.score : "—"}
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                of {report.maxScore}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3 md:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">
              <HeartHandshake size={11} /> Marriage Synthesis
            </Badge>
            {report.postMarriageOutlook ? (
              <Badge tone="periwinkle">
                Navamsa Outlook: {report.postMarriageOutlook}
              </Badge>
            ) : null}
            {report.dashaFavorable !== null ? (
              <Badge tone={report.dashaFavorable ? "gold" : "neutral"}>
                Dasha Window: {report.dashaFavorable ? "Favorable" : "Mixed / Reflective"}
              </Badge>
            ) : null}
          </div>

          <h4 className="font-serif text-2xl text-gold">
            {report.label ?? "Marriage Alignment Evaluated"}
          </h4>

          {report.dashaTiming ? (
            <p className="text-xs text-foreground-variant">
              Active Dasha context:{" "}
              <span className="font-semibold text-foreground">
                {report.dashaTiming.activeMaha ?? "—"}
                {report.dashaTiming.activeAntar ? ` / ${report.dashaTiming.activeAntar}` : ""}
                {report.dashaTiming.activePratyantar
                  ? ` / ${report.dashaTiming.activePratyantar}`
                  : ""}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      {/* Primary Indicators: 7th House, Navamsa, Upapada, Venus & Jupiter */}
      <div className="grid gap-4 md:grid-cols-2">
        {report.seventhHouse ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Seventh House &amp; Lord
            </p>
            <p className="mt-2 font-serif text-xl text-foreground">
              {report.seventhHouse.sign ?? "—"} • Lord {report.seventhHouse.lord ?? "—"}
            </p>
            <p className="mt-1 text-xs text-foreground-variant">
              {report.seventhHouse.lordHouse !== null
                ? `7th Lord in H${report.seventhHouse.lordHouse} (${report.seventhHouse.lordDignity ?? "standard"})`
                : "Lord placement evaluated"}
              {report.seventhHouse.sav !== null ? ` • SAV: ${report.seventhHouse.sav}` : ""}
              {report.seventhHouse.strength !== null
                ? ` • House Strength: ${report.seventhHouse.strength}`
                : ""}
            </p>
            {report.seventhHouse.planetsInH7.length > 0 ? (
              <p className="mt-2 text-xs text-periwinkle">
                Occupants: {report.seventhHouse.planetsInH7.join(", ")}
              </p>
            ) : null}
            {report.seventhHouse.kujaDoshaPresent !== null ? (
              <p className="mt-2 text-xs text-muted">
                Kuja Dosha:{" "}
                {report.seventhHouse.kujaDoshaPresent
                  ? report.seventhHouse.kujaDoshaCancelled
                    ? "Present (mitigated/cancelled by planetary conditions)"
                    : "Present — see cautionary factors"
                  : "Not present"}
              </p>
            ) : null}
          </div>
        ) : null}

        {report.navamsa ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
              Navamsa (D9) &amp; Darakaraka
            </p>
            <p className="mt-2 font-serif text-xl text-foreground">
              D9 7th: {report.navamsa.d9H7Sign ?? "—"} (Lord {report.navamsa.d9H7Lord ?? "—"})
            </p>
            <p className="mt-1 text-xs text-foreground-variant">
              D9 Venus in {report.navamsa.d9Venus ?? "—"}
              {report.navamsa.darakaraka
                ? ` • Darakaraka: ${report.navamsa.darakaraka} (D1 H${report.navamsa.darakarakaD1House ?? "—"}, D9 H${report.navamsa.darakarakaD9House ?? "—"})`
                : ""}
            </p>
          </div>
        ) : null}

        {report.upapada ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Upapada Lagna (UL)
            </p>
            <p className="mt-2 font-serif text-xl text-foreground">
              {report.upapada.house !== null ? `House ${report.upapada.house}` : "UL"} •{" "}
              {report.upapada.sign ?? "—"}
            </p>
            <p className="mt-1 text-xs text-foreground-variant">
              UL Lord: {report.upapada.lord ?? "—"}
              {report.upapada.secondHouse !== null
                ? ` • 2nd from UL: H${report.upapada.secondHouse} (Lord ${report.upapada.secondLord ?? "—"})`
                : ""}
            </p>
          </div>
        ) : null}

        {report.venus || report.jupiter ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
              Kalatrakaraka &amp; Brihaspati Indicators
            </p>
            <div className="mt-2 space-y-1.5 text-xs text-foreground-variant">
              {report.venus ? (
                <p>
                  <span className="font-semibold text-foreground">Venus:</span>{" "}
                  {report.venus.rashi ?? "—"} (H{report.venus.house ?? "—"},{" "}
                  {report.venus.dignity ?? "neutral"}
                  {report.venus.combust ? ", combust" : ""}
                  {report.venus.retro ? ", retro" : ""})
                </p>
              ) : null}
              {report.jupiter ? (
                <p>
                  <span className="font-semibold text-foreground">Jupiter:</span>{" "}
                  {report.jupiter.rashi ?? "—"} (H{report.jupiter.house ?? "—"},{" "}
                  {report.jupiter.dignity ?? "neutral"})
                </p>
              ) : null}
              {report.moon ? (
                <p>
                  <span className="font-semibold text-foreground">Moon:</span>{" "}
                  {report.moon.rashi ?? "—"} (H{report.moon.house ?? "—"},{" "}
                  {report.moon.dignity ?? "—"})
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Interpretive Stress Factors — strict non-probability policy */}
      {report.interpretiveStressFactors ? (
        <div className="rounded-2xl border border-periwinkle/30 bg-surface/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-periwinkle" />
              <h4 className="font-serif text-lg text-foreground">
                Relationship Stress &amp; Resilience Indicators (Interpretive)
              </h4>
            </div>
            {report.interpretiveStressFactors.score !== null ? (
              <Badge tone="periwinkle">
                Index: {report.interpretiveStressFactors.score}
                {report.interpretiveStressFactors.max !== null
                  ? `/${report.interpretiveStressFactors.max}`
                  : ""}
                {report.interpretiveStressFactors.label
                  ? ` (${report.interpretiveStressFactors.label})`
                  : ""}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Classical astrological friction notes for awareness and communication growth — not a statistical prediction or outcome forecast.
          </p>
          {report.interpretiveStressFactors.factors.length > 0 ? (
            <ul className="mt-3 space-y-1.5 text-xs text-foreground-variant">
              {report.interpretiveStressFactors.factors.map((f, idx) => (
                <li key={idx}>• {f}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Module Breakdown with Expandable Evidence */}
      {report.modules.length > 0 ? (
        <section className="space-y-3">
          <h4 className="font-serif text-xl text-foreground">
            Astrological Factor Breakdown &amp; Evidence
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {report.modules.map((mod) => {
              const isOpen = openModuleKey === mod.key;
              return (
                <div
                  key={mod.key}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenModuleKey(isOpen ? null : mod.key)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      {isOpen ? (
                        <ChevronDown size={14} className="shrink-0 text-gold" />
                      ) : (
                        <ChevronRight size={14} className="shrink-0 text-muted" />
                      )}
                      <span className="font-serif text-base text-foreground">{mod.title}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-gold tabular-nums">
                      {mod.score !== null && mod.max !== null
                        ? `${mod.score}/${mod.max}`
                        : mod.adjustment !== null
                          ? `${mod.adjustment >= 0 ? "+" : ""}${mod.adjustment}`
                          : "—"}
                    </span>
                  </button>

                  {isOpen ? (
                    <div className="mt-3 space-y-2 border-t border-border-subtle/70 pt-3 text-xs">
                      {mod.note ? <p className="text-muted">{mod.note}</p> : null}
                      {mod.evidence.adds.length > 0 ? (
                        <div>
                          <span className="font-semibold text-gold">Supportive: </span>
                          <span className="text-foreground-variant">
                            {mod.evidence.adds.join(", ")}
                          </span>
                        </div>
                      ) : null}
                      {mod.evidence.subs.length > 0 ? (
                        <div>
                          <span className="font-semibold text-error">Frictions: </span>
                          <span className="text-foreground-variant">
                            {mod.evidence.subs.join(", ")}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Strengths & Cautionary Factors */}
      {(report.strengthAreas.length > 0 || report.riskFactors.length > 0) ? (
        <div className="grid gap-4 md:grid-cols-2">
          {report.strengthAreas.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                Supportive Factors
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground-variant">
                {report.strengthAreas.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.riskFactors.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
                Cautionary &amp; Growth Factors
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground-variant">
                {report.riskFactors.map((r, idx) => (
                  <li key={idx}>• {r}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <UnknownSectionsFallback sections={report.unknownSections} />
    </div>
  );
}
