"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { DesktopTopBar } from "./DesktopTopBar";

export function AppShell({
  children,
  pageTitle,
}: {
  children: ReactNode;
  pageTitle: string;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen w-full">
      <Sidebar
        className="hidden lg:flex"
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((collapsed) => !collapsed)}
      />

      <div
        className={cn(
          "min-h-screen w-full min-w-0 transition-[padding-left] duration-300 ease-in-out",
          sidebarCollapsed ? "lg:pl-20" : "lg:pl-64",
        )}
      >
        <Header className="lg:hidden" />
        <DesktopTopBar title={pageTitle} className="hidden lg:flex" />

        <main className="pb-28 lg:pb-16">{children}</main>
      </div>

      <BottomNav className="lg:hidden" />
    </div>
  );
}
