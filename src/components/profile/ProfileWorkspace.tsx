"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogOut, Moon, Sparkles, Sun, Trash2, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useKundali } from "@/contexts/KundaliContext";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/Card";
import { Badge, EmptyState } from "@/components/ui/States";
import { cn } from "@/lib/utils";

export function ProfileWorkspace() {
  const { user, signOut } = useAuth();
  const {
    kundalis,
    activeKundali,
    selectKundali,
    chartStyle,
    setChartStyle,
    clearLocalCache,
  } = useKundali();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-6 pt-6 sm:px-8 lg:px-10">
      {/* Stitch My Celestial Profile Header Card */}
      <GlassCard variant="hero" className="rounded-[2rem] p-8 text-center">
        <div className="mx-auto relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-3xl border border-gold/30 bg-surface-elevated glow-starlight">
          {user?.photoURL ? (
            <Image
              src={user.photoURL}
              alt=""
              fill
              sizes="96px"
              className="object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <User size={34} className="text-gold" />
          )}
        </div>

        <h2 className="mt-5 font-serif text-3xl text-foreground">
          {user?.displayName || "Celestial Seeker"}
        </h2>
        <p className="mt-1 text-sm text-foreground-variant">
          {user?.email || "Authenticated Google Account"}
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Badge tone="gold">Firebase Verified</Badge>
          {activeKundali?.place ? <Badge tone="periwinkle">{activeKundali.place}</Badge> : null}
        </div>

        <div className="mt-6 flex justify-center">
          <Button variant="ghost" size="sm" loading={signingOut} onClick={handleSignOut}>
            <LogOut size={14} /> Sign Out
          </Button>
        </div>
      </GlassCard>

      {/* Big Three Summary Tiles (from Active Kundali Only) */}
      {activeKundali ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-2xl text-foreground">Celestial Triad</h3>
            <span className="text-xs text-muted">{activeKundali.name}</span>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <GlassCard className="p-5 text-center">
              <Sun size={18} className="mx-auto text-gold" />
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Sun
              </p>
              <p className="mt-1 font-serif text-lg text-foreground">
                {activeKundali.sunSign || "—"}
              </p>
            </GlassCard>

            <GlassCard className="p-5 text-center">
              <Moon size={18} className="mx-auto text-periwinkle" />
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Moon
              </p>
              <p className="mt-1 font-serif text-lg text-foreground">
                {activeKundali.moonSign || "—"}
              </p>
            </GlassCard>

            <GlassCard className="p-5 text-center">
              <Sparkles size={18} className="mx-auto text-gold" />
              <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                Lagna
              </p>
              <p className="mt-1 font-serif text-lg text-foreground">
                {activeKundali.lagna || "—"}
              </p>
            </GlassCard>
          </div>
        </section>
      ) : (
        <EmptyState
          title="Complete Your Astral Profile"
          description="Generate a Kundali chart to populate your Sun, Moon, Lagna triad and personalize every report."
          action={
            <ButtonLink href="/kundali?tab=manage" variant="gold">
              Create Kundali
            </ButtonLink>
          }
        />
      )}

      {/* Saved Kundalis Switcher */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl text-foreground">Saved Charts</h3>
          <ButtonLink href="/kundali?tab=manage" variant="outline-gold" size="sm">
            Manage Charts
          </ButtonLink>
        </div>

        {kundalis.length === 0 ? (
          <GlassCard className="text-sm text-muted">
            No locally cached charts for this account yet.
          </GlassCard>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {kundalis.map((k) => {
              const current = activeKundali?.id === k.id;
              return (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => selectKundali(k.id)}
                  className={cn(
                    "glass-card rounded-2xl p-4 text-left transition-all",
                    current ? "border-gold/50 bg-surface-elevated/90" : "hover:bg-surface-elevated/60",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-serif text-lg text-foreground">{k.name}</p>
                    {current ? <Badge tone="gold">Active</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {k.dob} • {k.place}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Preferences & Settings */}
      <GlassCard className="space-y-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
            Workspace Preferences
          </p>
          <h3 className="mt-1 font-serif text-2xl text-foreground">Chart & Account Settings</h3>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <p className="text-sm font-medium text-foreground">Default Vedic Chart Layout</p>
            <p className="text-xs text-muted">
              Used when requesting SVG diagrams from the Astro Engine.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={chartStyle === "north_indian" ? "gold" : "ghost"}
              size="sm"
              onClick={() => setChartStyle("north_indian")}
            >
              North Indian
            </Button>
            <Button
              variant={chartStyle === "south_indian" ? "gold" : "ghost"}
              size="sm"
              onClick={() => setChartStyle("south_indian")}
            >
              South Indian
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <p className="text-sm font-medium text-foreground">Sidereal Ayanamsa</p>
            <p className="text-xs text-muted">Lahiri Chitrapaksha (verified engine default)</p>
          </div>
          <Badge tone="periwinkle">Lahiri Sidereal</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <p className="text-sm font-medium text-foreground">Clear Saved Browser Charts</p>
            <p className="text-xs text-muted">
              Clears local chart references stored in this browser without affecting your account.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={clearLocalCache}>
            <Trash2 size={14} /> Clear Local List
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
