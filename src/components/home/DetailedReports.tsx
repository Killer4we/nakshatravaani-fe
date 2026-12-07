import Link from "next/link";
import { IconTile } from "@/components/ui/IconTile";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { DetailedReport } from "@/types/home";

export function DetailedReports({ items }: { items: DetailedReport[] }) {
  return (
    <section className="px-6 pt-12 pb-10 sm:px-8 lg:px-0">
      <SectionHeading title="Detailed Reports">
        <p className="mt-2 max-w-md text-sm text-muted">
          Comprehensive astrological blueprints generated for your specific transit.
        </p>
      </SectionHeading>

      <div className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <ReportRow key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

function ReportRow({ item }: { item: DetailedReport }) {
  return (
    <Link
      href={item.href}
      className="flex items-center gap-4 rounded-2xl bg-surface p-4 transition-colors hover:bg-surface-elevated"
    >
      <IconTile icon={item.icon} accent={item.accent} size="sm" />
      <div>
        <h3 className="font-serif text-base text-foreground sm:text-lg">{item.title}</h3>
        <p className="text-sm text-muted">{item.description}</p>
      </div>
    </Link>
  );
}
