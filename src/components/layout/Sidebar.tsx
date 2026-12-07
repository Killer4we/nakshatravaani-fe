"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen, Sparkles } from "lucide-react";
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
        "fixed inset-y-0 left-0 z-40 flex-col border-r border-border-subtle bg-background py-8 transition-[width] duration-300 ease-in-out",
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
          className="flex items-center gap-2 text-gold"
        >
          <Sparkles size={20} strokeWidth={1.5} />
          {!collapsed ? (
            <span className="font-serif text-xl font-semibold tracking-[0.15em] uppercase">
              Nakshatra Vani
            </span>
          ) : null}
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-pressed={!collapsed}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground/60 transition-colors hover:bg-surface hover:text-gold"
        >
          {collapsed ? (
            <PanelLeftOpen size={18} strokeWidth={1.75} />
          ) : (
            <PanelLeftClose size={18} strokeWidth={1.75} />
          )}
        </button>
      </div>

      <nav className="mt-12 flex flex-1 flex-col gap-1">
        {navItems.map(({ label, href, icon: Icon }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={collapsed ? label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-surface text-gold"
                  : "text-foreground/60 hover:bg-surface hover:text-foreground",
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
