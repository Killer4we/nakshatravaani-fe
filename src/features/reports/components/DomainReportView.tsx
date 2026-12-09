"use client";

import { AlertTriangle, Compass } from "lucide-react";
import { adaptDomainReport } from "@/features/reports/adapters/report-adapter";
import { UnknownSectionsFallback } from "@/features/reports/components/UnknownSectionsFallback";
import { Badge } from "@/components/ui/States";

export function DomainReportView({
  reportType,
  payload,
}: {
  reportType: string;
  payload: Record<string, unknown>;
}) {
  const report = adaptDomainReport(reportType, payload);

  return (
    <div className="space-y-7">
      {/* Strictly Non-Medical Disclaimer for Health Reports */}
      {reportType === "health" ? (
        <div
          role="note"
          className="flex items-start gap-3 rounded-2xl border border-periwinkle/35 bg-periwinkle/10 p-4 text-xs leading-relaxed text-foreground-variant"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-periwinkle" />
          <p>
            <span className="font-semibold text-foreground">Astrological Reflection Only:</span>{" "}
            Traditional Vedic health and Ayurvedic dosha indicators offer reflective wellness context and are{" "}
            <span className="font-semibold text-foreground">not</span> a medical diagnosis, clinical prognosis, or substitute for professional medical care.
          </p>
        </div>
      ) : null}

      {/* Overview Header */}
      <div className="rounded-3xl border border-gold/25 bg-surface/80 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Badge tone="gold">
              <Compass size={11} /> Domain Overview
            </Badge>
            <h4 className="font-serif text-2xl text-foreground">
              {report.label ?? "Astrological Synthesis"}
            </h4>
            {report.dChartsUsed.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {report.dChartsUsed.map((c) => (
                  <Badge key={c.chart} tone={c.used ? "periwinkle" : "neutral"}>
                    {c.chart}: {c.used ? "Included" : "Omitted"}
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          {report.score !== null ? (
            <div className="rounded-2xl border border-border-subtle bg-surface-elevated/80 px-5 py-3 text-right">
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                Domain Index
              </p>
              <p className="font-serif text-3xl text-gold tabular-nums">
                {report.score}
                {report.maxScore !== null ? (
                  <span className="text-sm text-muted">/{report.maxScore}</span>
                ) : null}
              </p>
            </div>
          ) : null}
        </div>

        {report.narrative ? (
          <p className="mt-4 text-sm leading-relaxed text-foreground-variant">
            {report.narrative}
          </p>
        ) : null}
      </div>

      {/* Health Specific Structured Sections */}
      {report.healthExtras ? (
        <div className="grid gap-4 md:grid-cols-2">
          {report.healthExtras.ayurvedicDosha ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                Ayurvedic Dosha Balance
              </p>
              <p className="mt-1.5 font-serif text-xl text-foreground">
                Primary Constitution: {report.healthExtras.ayurvedicDosha.primaryDosha ?? "—"}
              </p>
              {report.healthExtras.ayurvedicDosha.description ? (
                <p className="mt-1 text-xs leading-relaxed text-foreground-variant">
                  {report.healthExtras.ayurvedicDosha.description}
                </p>
              ) : null}
              {report.healthExtras.ayurvedicDosha.scores.length > 0 ? (
                <div className="mt-3 space-y-2">
                  {report.healthExtras.ayurvedicDosha.scores.map((d) => (
                    <div key={d.name} className="text-xs">
                      <div className="flex items-center justify-between tabular-nums">
                        <span className="text-foreground">{d.name}</span>
                        <span className="font-mono text-periwinkle">
                          {d.score}
                          {d.pct !== null ? ` (${d.pct}%)` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {report.healthExtras.vulnerableAreas.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
                Traditional Sign &amp; Body Tendencies
              </p>
              <ul className="mt-3 space-y-2 text-xs text-foreground-variant">
                {report.healthExtras.vulnerableAreas.map((area, idx) => (
                  <li key={idx} className="rounded-xl bg-surface-lowest/70 p-2.5">
                    <span className="font-semibold text-foreground">{area.bodyArea}</span>
                    {area.source || area.sign ? (
                      <span className="ml-1.5 text-muted">
                        ({[area.source, area.sign].filter(Boolean).join(" • ")})
                      </span>
                    ) : null}
                    {area.reason ? <p className="mt-0.5 text-muted">{area.reason}</p> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.healthExtras.longevity || report.healthExtras.marakaAnalysis ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5 md:col-span-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
                Classical Vitality Indicators
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2 text-xs text-foreground-variant">
                {report.healthExtras.longevity ? (
                  <div>
                    <p className="font-semibold text-foreground">
                      Vitality Classification: {report.healthExtras.longevity.classification ?? "—"}
                    </p>
                    {report.healthExtras.longevity.classicalBasis ? (
                      <p className="mt-1 text-muted">
                        {report.healthExtras.longevity.classicalBasis}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {report.healthExtras.marakaAnalysis ? (
                  <div>
                    <p className="font-semibold text-foreground">
                      Challenging Period Sensitivity:{" "}
                      {report.healthExtras.marakaAnalysis.riskLevel ?? "—"}
                    </p>
                    {report.healthExtras.marakaAnalysis.notes.length > 0 ? (
                      <ul className="mt-1 space-y-1 text-muted">
                        {report.healthExtras.marakaAnalysis.notes.map((n, i) => (
                          <li key={i}>• {n}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Children Specific Fertility Sphuta */}
      {report.childrenExtras ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {report.childrenExtras.beejaSphuta ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                Beeja Sphuta
              </p>
              <p className="mt-1 font-serif text-lg text-foreground">
                {report.childrenExtras.beejaSphuta.sign ?? "—"}
              </p>
              {report.childrenExtras.beejaSphuta.interpretation ? (
                <p className="mt-1.5 text-xs text-foreground-variant">
                  {report.childrenExtras.beejaSphuta.interpretation}
                </p>
              ) : null}
            </div>
          ) : null}
          {report.childrenExtras.kshetraSphuta ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
                Kshetra Sphuta
              </p>
              <p className="mt-1 font-serif text-lg text-foreground">
                {report.childrenExtras.kshetraSphuta.sign ?? "—"}
              </p>
              {report.childrenExtras.kshetraSphuta.interpretation ? (
                <p className="mt-1.5 text-xs text-foreground-variant">
                  {report.childrenExtras.kshetraSphuta.interpretation}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Loyalty Specific Dimensions */}
      {report.loyaltyExtras ? (
        <div className="space-y-4">
          {report.loyaltyExtras.ethicalNote ? (
            <p className="rounded-2xl border border-border-subtle bg-surface/80 p-4 text-xs text-periwinkle">
              {report.loyaltyExtras.ethicalNote}
            </p>
          ) : null}
          {report.loyaltyExtras.dimensions.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {report.loyaltyExtras.dimensions.map((dim) => (
                <div
                  key={dim.key}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-serif text-base text-foreground">{dim.title}</span>
                    <span className="font-mono font-semibold text-gold tabular-nums">
                      {dim.score !== null ? dim.score : "—"}
                      {dim.max !== null ? `/${dim.max}` : ""}
                    </span>
                  </div>
                  {dim.label ? <p className="mt-1 text-xs text-periwinkle">{dim.label}</p> : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Life Overview Cross-Domain Scores & Themes */}
      {report.lifeOverviewExtras ? (
        <div className="space-y-5">
          {report.lifeOverviewExtras.domainScores.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {report.lifeOverviewExtras.domainScores.map((d) => (
                <div
                  key={d.domain}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <p className="text-[11px] uppercase tracking-wider text-muted">{d.domain}</p>
                  <p className="mt-1 font-serif text-2xl text-gold tabular-nums">
                    {d.score !== null ? d.score : "—"}
                    {d.maxScore !== null ? (
                      <span className="text-xs text-muted">/{d.maxScore}</span>
                    ) : null}
                  </p>
                  {d.label ? <p className="mt-1 text-xs text-foreground-variant">{d.label}</p> : null}
                </div>
              ))}
            </div>
          ) : null}
          {report.lifeOverviewExtras.themes.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {report.lifeOverviewExtras.themes.map((t, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <p className="font-serif text-base text-gold">{t.theme}</p>
                  <p className="mt-1 text-xs leading-relaxed text-foreground-variant">
                    {t.description}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Module Breakdown */}
      {report.modules.length > 0 ? (
        <section className="space-y-3">
          <h4 className="font-serif text-xl text-foreground">Contributing House &amp; Planetary Modules</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {report.modules.map((m, idx) => {
              const pct =
                m.score !== null && m.max && m.max > 0
                  ? Math.max(0, Math.min(100, (m.score / m.max) * 100))
                  : 0;
              return (
                <div
                  key={`${m.name}-${idx}`}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-serif text-base text-foreground">{m.name}</span>
                    <span className="font-mono font-semibold text-gold tabular-nums">
                      {m.score !== null ? m.score : "—"}
                      {m.max !== null ? `/${m.max}` : ""}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-periwinkle to-gold"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {m.notes.length > 0 ? (
                    <ul className="mt-2.5 space-y-1 text-xs text-foreground-variant">
                      {m.notes.map((n, i) => (
                        <li key={i}>• {n}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Yogas */}
      {report.yogas.length > 0 ? (
        <section className="space-y-3">
          <h4 className="font-serif text-xl text-foreground">Supporting Yogas</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {report.yogas.map((y, i) => (
              <div
                key={`${y.name}-${i}`}
                className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-base text-gold">{y.name}</span>
                  {y.type ? (
                    <Badge tone={y.type === "negative" ? "danger" : "neutral"}>
                      {y.type}
                    </Badge>
                  ) : null}
                </div>
                {y.description ? (
                  <p className="mt-1.5 text-xs leading-relaxed text-foreground-variant">
                    {y.description}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Strengths & Challenges */}
      {(report.strengths.length > 0 || report.challenges.length > 0) ? (
        <div className="grid gap-4 md:grid-cols-2">
          {report.strengths.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                Positive Tendencies
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground-variant">
                {report.strengths.map((s, idx) => (
                  <li key={idx}>• {s}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {report.challenges.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
                Potential Challenges
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-foreground-variant">
                {report.challenges.map((c, idx) => (
                  <li key={idx}>• {c}</li>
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
