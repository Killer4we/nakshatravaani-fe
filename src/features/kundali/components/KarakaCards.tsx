"use client";

import type { KarakaItem } from "@/features/kundali/adapters/kundali-adapter";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";

const KARAKA_SUBTITLES: Record<string, string> = {
  Atmakaraka: "Soul significator & central karmic direction",
  Amatyakaraka: "Counsel, profession & career execution",
  Bhratrukaraka: "Mentors, siblings & righteous effort",
  Bhratrikaraka: "Mentors, siblings & righteous effort",
  Matrukaraka: "Nurturing, mind & foundational support",
  Matrikaraka: "Nurturing, mind & foundational support",
  Putrakaraka: "Creativity, progeny & intellectual output",
  Gnatikaraka: "Obstacles, competition & service resilience",
  Darakaraka: "Spouse, partnerships & relational mirror",
};

export function KarakaCards({ karakas }: { karakas: KarakaItem[] }) {
  if (karakas.length === 0) {
    return (
      <GlassCard>
        <p className="text-sm text-muted">
          No Chara Karaka assignments were returned in this Kundali payload.
        </p>
      </GlassCard>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {karakas.map((item) => (
        <div
          key={item.role}
          className="rounded-2xl border border-border-subtle bg-surface/80 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <Badge tone={item.role === "Atmakaraka" || item.role === "Darakaraka" ? "gold" : "neutral"}>
              {item.rank !== null ? `Rank ${item.rank}` : "Chara Karaka"}
            </Badge>
            {item.degInSign !== null ? (
              <span className="font-mono text-xs text-muted tabular-nums">
                {item.degInSign.toFixed(2)}°
              </span>
            ) : null}
          </div>

          <h4 className="mt-3 font-serif text-lg text-foreground">{item.role}</h4>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-gold">
            <span aria-hidden="true">{item.glyph}</span>
            {item.planet}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {KARAKA_SUBTITLES[item.role] ?? "Jaimini temporal planetary significator"}
          </p>
        </div>
      ))}
    </div>
  );
}
