"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { UserMenu } from "@/components/auth/UserMenu";
import { cn } from "@/lib/utils";
import { navItems } from "./nav-items";

interface SidebarProps {
  className?: string;
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ className, collapsed, onToggle }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex-col border-r border-border-subtle bg-background/85 backdrop-blur-xl py-8 transition-[width] duration-300 ease-in-out",
        collapsed ? "w-20 px-3" : "w-64 px-6",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center",
          collapsed ? "flex-col gap-4" : "justify-between",
        )}
      >
        <Link
          href="/"
          aria-label="Nakshatra Vani"
          className="flex items-center gap-2.5 text-gold"
        >
          <Sparkles size={20} strokeWidth={1.6} className="shrink-0" />
          {!collapsed ? (
            <span className="font-serif text-sm font-semibold leading-snug tracking-[0.18em] uppercase gold-text-glow">
              Nakshatra Vani
            </span>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={!collapsed}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-gold"
        >
          {collapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.75} />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.75} />
          )}
        </button>
      </div>

      <nav className="mt-12 flex flex-1 flex-col gap-1.5" aria-label="Primary navigation">
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all duration-300",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-surface text-gold border border-gold/20 glow-starlight"
                  : "text-muted hover:bg-surface/70 hover:text-foreground",
              )}
            >
              <Icon size={19} strokeWidth={1.75} />
              {!collapsed ? label : null}
            </Link>
          );
        })}
      </nav>

      <UserMenu collapsed={collapsed} />
    </aside>
  );
}
