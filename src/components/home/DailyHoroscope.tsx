import { Star } from "lucide-react";
import type { DailyHoroscope as DailyHoroscopeData } from "@/types/home";

function formatDate(iso: string) {
  return new Date(iso)
    .toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
}

export function DailyHoroscope({ data }: { data: DailyHoroscopeData }) {
  const [before, after] = data.summary.split("{highlight}");

  return (
    <section className="px-6 pt-10 sm:px-8 lg:px-0">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="mb-1 text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            Your Celestial Transit
          </p>
          <h2 className="font-serif text-2xl text-foreground sm:text-3xl">
            Daily Horoscope
          </h2>
        </div>
        <p className="text-xs font-medium tracking-widest text-foreground/50 uppercase">
          {data.zodiacSign} &bull; {formatDate(data.date)}
        </p>
      </div>

      <div className="rounded-3xl bg-surface p-6 sm:p-8 lg:p-10">
        <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-gold/40 px-3 py-1 text-[11px] font-semibold tracking-widest text-gold uppercase">
          <Star size={12} fill="currentColor" />
          {data.alignmentLabel}
        </span>

        <p className="font-serif text-2xl leading-relaxed text-foreground sm:text-[28px] lg:max-w-2xl">
          {before}
          <span className="text-gold">{data.highlightPhrase}</span>
          {after}
        </p>

        <div className="mt-8 flex gap-10 border-t border-border-subtle pt-6">
          <div>
            <p className="mb-1 text-xs font-medium tracking-widest text-foreground/50 uppercase">
              Luck Score
            </p>
            <p className="font-serif text-2xl text-gold">{data.luckScore}%</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium tracking-widest text-foreground/50 uppercase">
              Ruling Planet
            </p>
            <p className="font-serif text-2xl text-periwinkle">{data.rulingPlanet}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
