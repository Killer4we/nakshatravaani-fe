import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";

export function DesktopTopBar({
  title,
  className,
}: {
  title: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-b border-border-subtle px-10 py-6",
        className,
      )}
    >
      <h1 className="font-serif text-2xl text-foreground">{title}</h1>
      <button
        type="button"
        aria-label="Notifications"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-foreground/80 transition-colors hover:text-gold"
      >
        <Bell size={18} strokeWidth={1.75} />
      </button>
    </div>
  );
}
