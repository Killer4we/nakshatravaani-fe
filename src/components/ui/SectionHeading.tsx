import Link from "next/link";
import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  viewAllHref?: string;
  children?: ReactNode;
}

export function SectionHeading({
  eyebrow,
  title,
  viewAllHref,
  children,
}: SectionHeadingProps) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="font-serif text-2xl text-foreground sm:text-3xl">{title}</h2>
        {children}
      </div>
      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className="shrink-0 border-b border-gold/60 pb-0.5 text-xs font-semibold tracking-widest text-gold uppercase hover:text-gold-soft"
        >
          View All
        </Link>
      ) : null}
    </div>
  );
}
