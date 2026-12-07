import { ButtonLink } from "@/components/ui/Button";
import { Rail } from "@/components/ui/Rail";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { CelestialHighlight } from "@/types/home";

export function CelestialHighlights({ items }: { items: CelestialHighlight[] }) {
  return (
    <section className="px-6 pt-6 sm:px-8 lg:px-0 lg:pt-10">
      <SectionHeading title="Celestial Highlights" />
      <Rail
        ariaLabel="Celestial highlights"
        itemClassName="w-[78vw] max-w-[300px] sm:w-[320px] lg:w-[340px]"
        autoPlayMs={4500}
      >
        {items.map((item) => (
          <HighlightCard key={item.id} item={item} />
        ))}
      </Rail>
    </section>
  );
}

function HighlightCard({ item }: { item: CelestialHighlight }) {
  return (
    <div
      className="relative flex h-[380px] flex-col justify-end overflow-hidden rounded-[28px] p-6 sm:h-[420px]"
      style={{ backgroundImage: item.gradient }}
    >
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <div className="relative">
        <p className="mb-2 text-xs font-semibold tracking-[0.25em] text-foreground/70 uppercase">
          {item.eyebrow}
        </p>
        <h3 className="mb-5 font-serif text-3xl text-foreground">{item.title}</h3>
        <ButtonLink href={item.href} variant="outline-gold">
          {item.ctaLabel}
        </ButtonLink>
      </div>
    </div>
  );
}
