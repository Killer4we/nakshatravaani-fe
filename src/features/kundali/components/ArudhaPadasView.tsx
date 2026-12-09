"use client";

import { adaptArudhaPadas } from "@/features/kundali/adapters/analysis-adapter";
import { UnknownSectionsFallback } from "@/features/reports/components/UnknownSectionsFallback";
import { Badge } from "@/components/ui/States";

export function ArudhaPadasView({ data }: { data: unknown }) {
  const adapted = adaptArudhaPadas(data);

  if (!adapted.available && adapted.unknownSections.length === 0) {
    return <p className="text-sm text-muted">No Arudha Pada data returned for this chart.</p>;
  }

  return (
    <div className="space-y-6">
      {adapted.upapada ? (
        <div className="rounded-2xl border border-gold/30 bg-surface-elevated/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="gold">Upapada Lagna (A12)</Badge>
            {adapted.upapada.rule ? (
              <span className="text-[11px] uppercase tracking-wider text-muted">
                Rule: {adapted.upapada.rule.replace(/_/g, " ")}
              </span>
            ) : null}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3 text-xs">
            <div>
              <p className="text-muted">Upapada Sign</p>
              <p className="mt-0.5 font-serif text-lg text-gold">
                {adapted.upapada.arudhaSign ?? "—"}
              </p>
              {adapted.upapada.house !== null ? (
                <p className="text-muted">
                  H{adapted.upapada.house} ({adapted.upapada.houseSign ?? "—"})
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-muted">Upapada Lord</p>
              <p className="mt-0.5 font-serif text-lg text-foreground">
                {adapted.upapada.upapadaLord ?? adapted.upapada.lord ?? "—"}
              </p>
              {adapted.upapada.upapadaLordDignity ? (
                <p className="text-periwinkle">
                  Dignity: {adapted.upapada.upapadaLordDignity}
                </p>
              ) : null}
            </div>
            <div>
              <p className="text-muted">2nd from Upapada</p>
              <p className="mt-0.5 font-serif text-lg text-foreground">
                {adapted.upapada.secondFromUpapada ?? "—"}
              </p>
              {adapted.upapada.secondFromUpapadaLord ? (
                <p className="text-muted">Lord: {adapted.upapada.secondFromUpapadaLord}</p>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {adapted.padas.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {adapted.padas.map((item) => (
            <div
              key={item.code}
              className="rounded-2xl border border-border-subtle bg-surface-elevated/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-lg text-gold">{item.code}</span>
                {item.house !== null ? (
                  <Badge tone="neutral">H{item.house}</Badge>
                ) : null}
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground">
                Arudha Sign: <span className="text-periwinkle">{item.arudhaSign ?? "—"}</span>
              </p>
              <p className="mt-1 text-xs text-foreground-variant">
                {item.houseSign ? `From ${item.houseSign}` : ""}
                {item.lord ? ` • Lord ${item.lord}` : ""}
                {item.lordSign ? ` (${item.lordSign})` : ""}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                <span>Distance: {item.distance !== null ? item.distance : "—"}</span>
                {item.rule ? <span>{item.rule.replace(/_/g, " ")}</span> : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <UnknownSectionsFallback sections={adapted.unknownSections} />
    </div>
  );
}
