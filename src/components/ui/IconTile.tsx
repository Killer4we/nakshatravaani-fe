import { cn } from "@/lib/utils";
import type { IconAccent } from "@/types/home";
import { iconMap, type IconName } from "./icon-map";

const accentClasses: Record<IconAccent, string> = {
  navy: "bg-[#1c2740] text-[#9db4ea]",
  amber: "bg-[#2e2013] text-gold-soft",
  indigo: "bg-[#1a1f3d] text-[#a7aeea]",
  neutral: "bg-surface-elevated text-foreground/70",
};

interface IconTileProps {
  icon: IconName | string;
  accent: IconAccent;
  size?: "sm" | "md";
  className?: string;
}

export function IconTile({ icon, accent, size = "md", className }: IconTileProps) {
  const Icon = iconMap[icon as IconName];

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl",
        size === "md" ? "h-14 w-14" : "h-11 w-11",
        accentClasses[accent],
        className,
      )}
    >
      {Icon ? <Icon size={size === "md" ? 24 : 20} strokeWidth={1.75} /> : null}
    </div>
  );
}
