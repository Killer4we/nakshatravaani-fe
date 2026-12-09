"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 rounded-t-[2rem] border-t border-border-starlight bg-background/75 backdrop-blur-xl glow-starlight",
        className,
      )}
    >
      <ul className="flex items-stretch justify-between px-3">
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center gap-1 py-3 text-[10px] font-medium tracking-[0.14em] uppercase transition-colors duration-300",
                  isActive ? "text-gold gold-text-glow" : "text-muted hover:text-foreground",
                )}
              >
                <Icon size={20} strokeWidth={isActive ? 2 : 1.65} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
