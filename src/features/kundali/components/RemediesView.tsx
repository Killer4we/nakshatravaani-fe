"use client";

import { AlertTriangle, Sparkles } from "lucide-react";
import { adaptRemedies } from "@/features/kundali/adapters/analysis-adapter";
import { UnknownSectionsFallback } from "@/features/reports/components/UnknownSectionsFallback";
import { Badge } from "@/components/ui/States";

export function RemediesView({ data }: { data: unknown }) {
  const adapted = adaptRemedies(data);

  if (!adapted.available && adapted.unknownSections.length === 0) {
    return <p className="text-sm text-muted">No Vedic remedies were returned for this chart.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Header Metadata Strip */}
      <div className="grid gap-3 rounded-2xl border border-border-subtle bg-surface-elevated/60 p-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div>
          <p className="text-muted">Lagna &amp; Lord</p>
          <p className="mt-1 font-serif text-base text-gold">
            {adapted.lagnaSign ?? "—"} ({adapted.lagnaLord ?? "—"})
          </p>
        </div>
        <div>
          <p className="text-muted">Yogakaraka</p>
          <p className="mt-1 font-serif text-base text-periwinkle">
            {adapted.yogakaraka ?? "—"}
          </p>
        </div>
        <div>
          <p className="text-muted">Active Dasha</p>
          <p className="mt-1 font-serif text-base text-foreground">
            {adapted.currentDasha?.maha ?? "—"}
            {adapted.currentDasha?.antar ? ` / ${adapted.currentDasha.antar}` : ""}
          </p>
        </div>
        {adapted.summary ? (
          <div>
            <p className="text-muted">Affliction Overview</p>
            <p className="mt-1 font-mono text-sm text-foreground tabular-nums">
              {adapted.summary.totalAfflicted ?? 0} total (
              {adapted.summary.severeCount ?? 0} severe /{" "}
              {adapted.summary.moderateCount ?? 0} mod /{" "}
              {adapted.summary.mildCount ?? 0} mild)
            </p>
          </div>
        ) : null}
      </div>

      {/* Afflicted Planets */}
      {adapted.afflictedPlanets.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
            Afflicted Planets Assessed
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {adapted.afflictedPlanets.map((item) => (
              <div
                key={item.planet}
                className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-lg text-foreground">
                    <span className="mr-1.5 text-gold" aria-hidden="true">
                      {item.glyph}
                    </span>
                    {item.planet}
                  </span>
                  {item.severity ? (
                    <Badge tone={item.severity === "severe" ? "danger" : "neutral"}>
                      {item.severity}
                    </Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {item.house !== null ? `House ${item.house}` : ""}
                  {item.strength !== null ? ` • Strength ${item.strength}` : ""}
                </p>
                {item.reasons.length > 0 ? (
                  <ul className="mt-2 space-y-1 text-xs text-foreground-variant">
                    {item.reasons.map((r, i) => (
                      <li key={i}>• {r}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Priority Remedies */}
      {adapted.priorityRemedies.length > 0 ? (
        <section className="space-y-3">
          <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
            Priority Classical Remedies
          </h4>
          <div className="grid gap-3 md:grid-cols-2">
            {adapted.priorityRemedies.map((rem) => (
              <div
                key={`${rem.rank ?? "x"}-${rem.planet}`}
                className="space-y-2.5 rounded-2xl border border-border-subtle bg-surface/80 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {rem.rank !== null ? (
                      <Badge tone="gold">#{rem.rank}</Badge>
                    ) : null}
                    <span className="font-serif text-lg text-foreground">
                      <span className="mr-1 text-gold" aria-hidden="true">
                        {rem.glyph}
                      </span>
                      {rem.planet}
                    </span>
                  </div>
                  {rem.wearingType ? (
                    <Badge tone="periwinkle">{rem.wearingType.replace(/_/g, " ")}</Badge>
                  ) : null}
                </div>

                {rem.functionalRole ? (
                  <p className="text-xs text-muted">{rem.functionalRole}</p>
                ) : null}
                {rem.wearingNote ? (
                  <p className="text-xs leading-relaxed text-foreground-variant">
                    {rem.wearingNote}
                  </p>
                ) : null}

                <dl className="space-y-1 border-t border-border-subtle/70 pt-2 text-xs">
                  {rem.gem ? (
                    <div>
                      <dt className="inline font-semibold text-gold">Gemstone: </dt>
                      <dd className="inline text-foreground-variant">
                        {rem.gem}
                        {rem.gemAlt ? ` (Alt: ${rem.gemAlt})` : ""}
                      </dd>
                    </div>
                  ) : null}
                  {rem.mantra ? (
                    <div>
                      <dt className="inline font-semibold text-periwinkle">Mantra: </dt>
                      <dd className="inline text-foreground-variant">{rem.mantra}</dd>
                    </div>
                  ) : null}
                  {rem.charity ? (
                    <div>
                      <dt className="inline font-semibold text-foreground">Charity: </dt>
                      <dd className="inline text-foreground-variant">{rem.charity}</dd>
                    </div>
                  ) : null}
                  {rem.fasting ? (
                    <div>
                      <dt className="inline font-semibold text-foreground">Fasting: </dt>
                      <dd className="inline text-foreground-variant">{rem.fasting}</dd>
                    </div>
                  ) : null}
                  {rem.shantiPuja ? (
                    <div>
                      <dt className="inline font-semibold text-foreground">Shanti Puja: </dt>
                      <dd className="inline text-foreground-variant">{rem.shantiPuja}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Gemstone Conflicts */}
      {adapted.gemConflicts.length > 0 ? (
        <section className="space-y-3">
          <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-error">
            <AlertTriangle size={13} /> Gemstone Compatibility Cautions
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {adapted.gemConflicts.map((c, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-error/30 bg-error-container/25 p-4 text-xs"
              >
                <p className="font-semibold text-foreground">
                  {c.gem1} vs. {c.gem2}
                </p>
                {c.reason ? <p className="mt-1 text-error">{c.reason}</p> : null}
                {c.advice ? <p className="mt-1 text-foreground-variant">{c.advice}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* General Advice */}
      {adapted.generalAdvice.length > 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-surface/80 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
            <Sparkles size={12} /> General Guidance
          </p>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-foreground-variant">
            {adapted.generalAdvice.map((tip, idx) => (
              <li key={idx}>• {tip}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <UnknownSectionsFallback sections={adapted.unknownSections} />
    </div>
  );
}
