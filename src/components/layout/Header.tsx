"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";

export function Header({ className }: { className?: string }) {
  const { user } = useAuth();
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "flex items-center justify-between border-b border-border-subtle bg-background px-6 py-4",
        className,
      )}
    >
      <BrandMark stacked />
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Notifications"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-foreground/80 transition-colors hover:text-gold"
        >
          <Bell size={18} strokeWidth={1.75} />
        </button>
        <Link
          href={user ? "/profile" : `/login?next=${encodeURIComponent(pathname)}`}
          aria-label={user ? "Your profile" : "Sign in"}
          className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-surface text-foreground/80 transition-colors hover:text-gold"
        >
          {user?.photoURL ? (
            <Image
              src={user.photoURL}
              alt=""
              fill
              sizes="40px"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <User size={18} strokeWidth={1.75} />
          )}
        </Link>
      </div>
    </header>
  );
}
