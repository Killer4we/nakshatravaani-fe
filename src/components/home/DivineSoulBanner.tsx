import { ButtonLink } from "@/components/ui/Button";
import { IconTile } from "@/components/ui/IconTile";
import { cn } from "@/lib/utils";
import type { PremiumOffer } from "@/types/home";

export function DivineSoulBanner({
  offer,
  className,
}: {
  offer: PremiumOffer;
  className?: string;
}) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl p-6 sm:p-8", className)}
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 15%, #2a2f57 0%, #15162c 45%, #09090d 85%)",
      }}
    >
      <div className="flex items-start gap-4">
        <IconTile icon={offer.icon} accent="amber" />
        <div>
          <h3 className="mb-2 font-serif text-xl text-foreground sm:text-2xl">
            {offer.title}
          </h3>
          <p className="text-sm text-muted">{offer.description}</p>
        </div>
      </div>
      <ButtonLink
        href={offer.href}
        variant="filled-periwinkle"
        className="mt-6 w-full sm:w-auto"
      >
        {offer.ctaLabel}
      </ButtonLink>
    </div>
  );
}
