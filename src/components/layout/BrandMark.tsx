import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  stacked?: boolean;
  className?: string;
}

export function BrandMark({ stacked = false, className }: BrandMarkProps) {
  return (
    <div className={cn("flex items-center gap-2.5 text-gold", className)}>
      <Sparkles size={19} strokeWidth={1.6} className="shrink-0" />
      <span
        className={cn(
          "font-serif font-semibold tracking-[0.2em] uppercase gold-text-glow",
          stacked ? "text-base leading-tight" : "text-lg",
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
