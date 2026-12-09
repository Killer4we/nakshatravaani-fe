"use client";

import { Briefcase } from "lucide-react";
import { adaptCareerReport } from "@/features/reports/adapters/report-adapter";
import { UnknownSectionsFallback } from "@/features/reports/components/UnknownSectionsFallback";
import { Badge } from "@/components/ui/States";

export function CareerReportView({ payload }: { payload: Record<string, unknown> }) {
  const report = adaptCareerReport(payload);

  const bScore = report.businessVsService?.businessScore ?? 0;
  const sScore = report.businessVsService?.serviceScore ?? 0;
  const totalOrientation = bScore + sScore;
  const businessSharePct =
    report.businessVsService?.hasBothScores && totalOrientation > 0
      ? Math.round((bScore / totalOrientation) * 100)
      : 50;

  return (
    <div className="space-y-7">
      {/* Career Overview Hero */}
      <div className="rounded-3xl border border-gold/25 bg-surface/80 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="gold">
                <Briefcase size={11} /> Career Intelligence
              </Badge>
              {report.archetypeTag ? (
                <Badge tone="periwinkle">{report.archetypeTag}</Badge>
              ) : null}
            </div>
            <h4 className="font-serif text-2xl text-foreground">
              {report.careerStrength ?? "Career Alignment"}
            </h4>
            {report.archetype ? (
              <p className="text-sm font-medium text-gold">{report.archetype}</p>
            ) : null}
          </div>

          {report.overallScore !== null ? (
            <div className="rounded-2xl border border-border-subtle bg-surface-elevated/80 px-5 py-3 text-right">
              <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
                Overall Score
              </p>
              <p className="font-serif text-3xl text-gold tabular-nums">
                {report.overallScore}
                <span className="text-sm text-muted">/{report.maxScore}</span>
              </p>
            </div>
          ) : null}
        </div>

        {report.narrativeSummary ? (
          <p className="mt-4 text-sm leading-relaxed text-foreground-variant">
            {report.narrativeSummary}
          </p>
        ) : null}
        {report.scoreContext ? (
          <p className="mt-2 text-xs leading-relaxed text-periwinkle">
            {report.scoreContext}
          </p>
        ) : null}

        {report.professionDomains.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {report.professionDomains.map((domain) => (
              <Badge key={domain} tone="neutral">
                {domain}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>

      {/* Business vs Service Comparison Gauge (ONLY when backend provides both numeric scores) */}
      {report.businessVsService ? (
        <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
                Business vs. Service Orientation
              </p>
              <h4 className="mt-1 font-serif text-xl text-foreground">
                {report.businessVsService.verdict ?? "Orientation Evaluated"}
              </h4>
            </div>
            {report.businessVsService.confidence ? (
              <Badge tone="gold">
                Confidence: {report.businessVsService.confidence}
              </Badge>
            ) : null}
          </div>

          {report.businessVsService.hasBothScores ? (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-gold">
                  Business: {report.businessVsService.businessScore}
                </span>
                {report.businessVsService.differential !== null ? (
                  <span className="text-muted">
                    Diff: {report.businessVsService.differential}
                  </span>
                ) : null}
                <span className="text-periwinkle">
                  Service: {report.businessVsService.serviceScore}
                </span>
              </div>
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-surface-highest"
                aria-hidden="true"
              >
                <div
                  className="bg-gold"
                  style={{ width: `${businessSharePct}%` }}
                />
                <div
                  className="bg-periwinkle"
                  style={{ width: `${100 - businessSharePct}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted">
              Numeric Business vs. Service scores were not supplied in this response.
            </p>
          )}

          {report.businessVsService.keyFactors.length > 0 ? (
            <ul className="mt-4 space-y-1 text-xs text-foreground-variant">
              {report.businessVsService.keyFactors.map((f, idx) => (
                <li key={idx}>• {f}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {/* Houses, Amatyakaraka, D10 */}
      <div className="grid gap-4 md:grid-cols-2">
        {report.tenthHouse ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              Tenth House (Karma Bhava) &amp; Lord
            </p>
            <p className="mt-2 font-serif text-xl text-foreground">
              {report.tenthHouse.sign ?? "—"} • Lord {report.tenthHouse.lord ?? "—"}
            </p>
            <p className="mt-1 text-xs text-foreground-variant">
              {report.tenthHouse.lordHouse !== null
                ? `10th Lord in H${report.tenthHouse.lordHouse} (${report.tenthHouse.lordDignity ?? "—"})`
                : ""}
              {report.tenthHouse.lordStrength !== null
                ? ` • Strength: ${report.tenthHouse.lordStrength}`
                : ""}
              {report.tenthHouse.houseSav !== null
                ? ` • SAV: ${report.tenthHouse.houseSav}`
                : ""}
            </p>
            {report.tenthHouse.planetsIn10th.length > 0 ? (
              <p className="mt-2 text-xs text-periwinkle">
                Planets in 10th: {report.tenthHouse.planetsIn10th.join(", ")}
              </p>
            ) : null}
          </div>
        ) : null}

        {report.amatyakaraka ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
              Amatyakaraka (Jaimini Career Significator)
            </p>
            <p className="mt-2 font-serif text-xl text-foreground">
              {report.amatyakaraka.planet ?? "—"} in {report.amatyakaraka.sign ?? "—"}
            </p>
            <p className="mt-1 text-xs text-foreground-variant">
              House {report.amatyakaraka.house ?? "—"} • Dignity:{" "}
              {report.amatyakaraka.dignity ?? "—"}
              {report.amatyakaraka.strength !== null
                ? ` • Strength: ${report.amatyakaraka.strength}`
                : ""}
            </p>
          </div>
        ) : null}

        {report.d10Analysis ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
              D10 Dasamsa Validation
            </p>
            {!report.d10Analysis.available ? (
              <p className="mt-2 text-xs text-muted">D10 Dasamsa chart was not included.</p>
            ) : (
              <div className="mt-2 space-y-1 text-xs text-foreground-variant">
                <p className="font-serif text-lg text-foreground">
                  D10 Lagna: {report.d10Analysis.lagnaSign ?? "—"} (Lord{" "}
                  {report.d10Analysis.lagnaLord ?? "—"})
                </p>
                <p>
                  D10 10th House: {report.d10Analysis.tenthHouseSign ?? "—"} (Lord{" "}
                  {report.d10Analysis.tenthHouseLord ?? "—"})
                </p>
                <p>
                  D1 Confirmation:{" "}
                  {report.d10Analysis.confirmsD1 ? "Confirmed in D10" : "Distinct D10 emphasis"}
                  {report.d10Analysis.yogaCount !== null
                    ? ` • D10 Yogas: ${report.d10Analysis.yogaCount}`
                    : ""}
                </p>
              </div>
            )}
          </div>
        ) : null}

        {report.dashaTiming && report.dashaTiming.available ? (
          <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-periwinkle">
              Career Dasha Timing
            </p>
            <p className="mt-2 font-serif text-lg text-foreground">
              {report.dashaTiming.mahadasha ?? "—"} /{" "}
              {report.dashaTiming.antardasha ?? "—"}
              {report.dashaTiming.quality ? ` (${report.dashaTiming.quality})` : ""}
            </p>
            {report.dashaTiming.reason ? (
              <p className="mt-1 text-xs leading-relaxed text-foreground-variant">
                {report.dashaTiming.reason}
              </p>
            ) : null}
            {report.dashaTiming.upcomingPeak ? (
              <p className="mt-2 text-xs text-gold">
                Peak Window: {report.dashaTiming.upcomingPeak.planet ?? ""}/
                {report.dashaTiming.upcomingPeak.antardasha ?? ""}{" "}
                ({report.dashaTiming.upcomingPeak.start ?? "?"} to{" "}
                {report.dashaTiming.upcomingPeak.end ?? "?"})
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* 9-Module Score Breakdown */}
      {report.modules.length > 0 ? (
        <section className="space-y-3">
          <h4 className="font-serif text-xl text-foreground">Career Module Scores</h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.modules.map((m) => {
              const barPct =
                m.score !== null && m.max && m.max > 0
                  ? Math.max(0, Math.min(100, (m.score / m.max) * 100))
                  : 0;
              return (
                <div
                  key={m.key}
                  className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">{m.title}</span>
                    <span className="font-mono font-semibold text-gold tabular-nums">
                      {m.score !== null ? m.score : "—"}
                      {m.max !== null ? `/${m.max}` : ""}
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-periwinkle to-gold"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Strengths & Challenges */}
      {(report.strengths.length > 0 || report.challenges.length > 0) ? (
        <div className="grid gap-4 md:grid-cols-2">
          {report.strengths.length > 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface/80 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                Positive Career Indicators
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
                Friction &amp; Effort Areas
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
