"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export function UserMenu({ collapsed = false }: { collapsed?: boolean }) {
  const { user, loading, signOut } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl px-4 py-3",
          collapsed && "justify-center px-0",
        )}
      >
        <span className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-surface" />
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent(pathname)}`}
        title={collapsed ? "Sign in" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl border border-border-subtle px-4 py-3 text-sm text-foreground/70 transition-colors hover:border-gold/40 hover:text-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface">
          <User size={16} strokeWidth={1.75} />
        </span>
        {!collapsed ? "Sign in" : null}
      </Link>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2",
        collapsed && "flex-col px-0 py-2",
      )}
    >
      <span className="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full bg-surface">
        {user.photoURL ? (
          <Image
            src={user.photoURL}
            alt=""
            fill
            sizes="36px"
            className="object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <User size={16} strokeWidth={1.75} className="m-auto" />
        )}
      </span>

      {!collapsed ? (
        <span className="min-w-0 flex-1 truncate text-sm text-foreground/80">
          {user.displayName ?? "Signed in"}
        </span>
      ) : null}

      <button
        type="button"
        onClick={handleSignOut}
        aria-label="Sign out"
        title={collapsed ? "Sign out" : undefined}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/50 transition-colors hover:bg-surface hover:text-gold"
      >
        <LogOut size={15} strokeWidth={1.75} />
      </button>
    </div>
  );
}
