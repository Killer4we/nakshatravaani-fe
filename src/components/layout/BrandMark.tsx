import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  stacked?: boolean;
  className?: string;
}

export function BrandMark({ stacked = false, className }: BrandMarkProps) {
  return (
    <div className={cn("flex items-center gap-2 text-gold", className)}>
      <Sparkles size={20} strokeWidth={1.5} />
      <span
        className={cn(
          "font-serif font-semibold tracking-[0.15em] uppercase",
          stacked ? "text-lg leading-tight" : "text-xl",
        )}
      >
        {stacked ? (
          <>
            Nakshatra
            <br />
            Vani
          </>
        ) : (
          "Nakshatra Vani"
        )}
      </span>
    </div>
  );
}
