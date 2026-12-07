import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IconTile } from "@/components/ui/IconTile";
import { Rail } from "@/components/ui/Rail";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { SacredService } from "@/types/home";

export function SacredServices({ items }: { items: SacredService[] }) {
  return (
    <section className="px-6 pt-12 sm:px-8 lg:px-0">
      <SectionHeading title="Sacred Services" viewAllHref="/services" />
      <Rail ariaLabel="Sacred services" itemClassName="w-[260px] sm:w-[280px]">
        {items.map((item) => (
          <ServiceCard key={item.id} item={item} />
        ))}
      </Rail>
    </section>
  );
}

function ServiceCard({ item }: { item: SacredService }) {
  return (
    <Link
      href={item.href}
      className="flex h-[230px] flex-col justify-between rounded-3xl bg-surface p-6 transition-colors hover:bg-surface-elevated"
    >
      <IconTile icon={item.icon} accent={item.accent} />
      <div className="mt-4">
        <h3 className="mb-2 font-serif text-xl text-foreground">{item.title}</h3>
        <p className="text-sm text-muted">{item.description}</p>
      </div>
      <ArrowRight className="mt-4 self-end text-gold" size={18} />
    </Link>
  );
}
