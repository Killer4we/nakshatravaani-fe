"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useKundali } from "@/contexts/KundaliContext";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";

export function Header({ className }: { className?: string }) {
  const { user } = useAuth();
  const { activeKundali } = useKundali();
  const pathname = usePathname();

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex items-center justify-between border-b border-border-subtle bg-background/80 px-5 py-3.5 backdrop-blur-xl",
        className,
      )}
    >
      <Link href="/" aria-label="Nakshatra Vani Home">
        <BrandMark stacked />
      </Link>
      <div className="flex items-center gap-2.5">
        {user && activeKundali ? (
          <Link
            href="/kundali"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-surface px-3 py-1.5 text-[11px] text-foreground-variant"
          >
            <Sparkles size={12} className="text-gold" />
            <span className="max-w-[110px] truncate">{activeKundali.name}</span>
          </Link>
        ) : null}
        <Link
          href={user ? "/profile" : `/login?next=${encodeURIComponent(pathname)}`}
          aria-label={user ? "Your profile" : "Sign in"}
          className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-surface text-foreground/80 transition-colors hover:border-gold/40 hover:text-gold"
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
