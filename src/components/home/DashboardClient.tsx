"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Compass,
  HeartHandshake,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useKundali } from "@/contexts/KundaliContext";
import { ButtonLink } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/Card";
import { Badge } from "@/components/ui/States";

const SACRED_SERVICES = [
  {
    id: "kundali-charts",
    title: "Birth Chart & Vargas",
    description: "Inspect D1 through D60 charts, planetary positions, and active Yogas.",
    href: "/kundali",
    icon: Compass,
    accent: "text-periwinkle bg-primary-container/80",
  },
  {
    id: "ai-astrologer",
    title: "AI Astrologer",
    description: "Consult the Oracle on career, timing windows, and relationships.",
    href: "/chat",
    icon: Sparkles,
    accent: "text-gold bg-gold-container/70",
  },
  {
    id: "guna-milan",
    title: "Kundali Matching",
    description: "Analyze 36-Guna Ashta Kuta synchronicity and Manglik checks.",
    href: "/kundali?tab=matching",
    icon: HeartHandshake,
    accent: "text-gold bg-gold/15",
  },
  {
    id: "reports-hub",
    title: "Celestial Reports",
    description: "Generate marriage, career, wealth, and full PDF blueprints.",
    href: "/reports",
    icon: BookOpen,
    accent: "text-periwinkle bg-surface-highest/60",
  },
] as const;

const REPORT_CARDS = [
  {
    id: "marriage",
    title: "Marriage Report",
    description: "7th house synastry, Navamsha strength, and union outlook.",
    href: "/reports?type=marriage",
    icon: HeartHandshake,
  },
  {
    id: "career",
    title: "Career & Business",
    description: "D10 Dasamsa strength, profession domains, and growth cycles.",
    href: "/reports?type=career",
    icon: Wallet,
  },
  {
    id: "wealth",
    title: "Wealth & Dhana",
    description: "Financial yogas, asset accumulation, and prosperity indicators.",
    href: "/reports?type=wealth",
    icon: Star,
  },
  {
    id: "loyalty",
    title: "Loyalty Report",
    description: "Commitment depth, emotional steadiness, and partnership harmony.",
    href: "/reports?type=loyalty",
    icon: ShieldCheck,
  },
  {
    id: "education",
    title: "Educational Report",
    description: "Academic focus, Mercury-Jupiter strength, and learning milestones.",
    href: "/reports?type=education",
    icon: BookOpen,
  },
  {
    id: "life-overview",
    title: "Overall Life Overview",
    description: "Holistic D1 synthesis across core houses and life themes.",
    href: "/reports?type=life-overview",
    icon: Compass,
  },
] as const;

export function DashboardClient() {
  const { user, loading: authLoading } = useAuth();
  const { activeKundali, kundalis } = useKundali();

  return (
    <div className="lg:mx-auto lg:max-w-6xl lg:px-10">
      {/* Stitch Editorial Header & Celestial Overview */}
      <section className="px-6 pt-6 sm:px-8 lg:px-0 lg:pt-8">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
              Celestial Workspace
            </p>
            <h2 className="mt-1 font-serif text-2xl text-foreground sm:text-3xl">
              {user ? `Namaste, ${user.displayName?.split(" ")[0] || "Seeker"}` : "Nakshatra Vani"}
            </h2>
          </div>
          {kundalis.length > 0 ? (
            <Badge tone="gold">{kundalis.length} Saved {kundalis.length === 1 ? "Chart" : "Charts"}</Badge>
          ) : null}
        </div>

        {/* Highlights Row (Stitch Horizon Cards) */}
        <div className="scrollbar-none -mx-6 flex gap-4 overflow-x-auto px-6 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
          <Link
            href="/kundali"
            className="group relative flex h-56 min-w-[270px] flex-col justify-between overflow-hidden rounded-[2rem] p-6 transition-transform duration-300 hover:-translate-y-0.5 lg:min-w-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 65% 25%, rgba(225,194,150,0.34) 0%, rgba(12,24,41,0.92) 55%, #131315 100%)",
            }}
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Natal Blueprint
            </span>
            <div>
              <h3 className="font-serif text-2xl text-foreground">D1–D60 Kundali</h3>
              <p className="mt-1 text-xs text-foreground-variant">
                Explore divisional charts, planetary degrees, and yogas.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border-starlight bg-surface/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur">
                Open Charts <ArrowRight size={13} className="text-gold" />
              </span>
            </div>
          </Link>

          <Link
            href="/kundali?tab=matching"
            className="group relative flex h-56 min-w-[270px] flex-col justify-between overflow-hidden rounded-[2rem] p-6 transition-transform duration-300 hover:-translate-y-0.5 lg:min-w-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 35% 30%, rgba(188,199,222,0.28) 0%, rgba(12,24,41,0.9) 55%, #1c1b1d 100%)",
            }}
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-periwinkle">
              Divine Synchronicity
            </span>
            <div>
              <h3 className="font-serif text-2xl text-foreground">Guna Milan Matching</h3>
              <p className="mt-1 text-xs text-foreground-variant">
                36-point Ashta Kuta compatibility and Manglik alignment.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border-starlight bg-surface/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur">
                Match Charts <ArrowRight size={13} className="text-periwinkle" />
              </span>
            </div>
          </Link>

          <Link
            href="/chat"
            className="group relative flex h-56 min-w-[270px] flex-col justify-between overflow-hidden rounded-[2rem] p-6 transition-transform duration-300 hover:-translate-y-0.5 lg:min-w-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 50% 25%, rgba(225,194,150,0.22) 0%, rgba(35,21,0,0.65) 45%, #131315 100%)",
            }}
          >
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
              Live Guidance
            </span>
            <div>
              <h3 className="font-serif text-2xl text-foreground">Consult the Oracle</h3>
              <p className="mt-1 text-xs text-foreground-variant">
                Stream real-time astrological answers grounded in your chart.
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-surface/60 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold backdrop-blur">
                Ask Oracle <ArrowRight size={13} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <div className="lg:flex lg:items-start lg:gap-10">
        <div className="min-w-0 lg:flex-1">
          {/* Active Kundali Card (Real Data Only — Zero Mock Profiles) */}
          <section className="px-6 pt-10 sm:px-8 lg:px-0">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-gold">
                  Active Birth Blueprint
                </p>
                <h2 className="font-serif text-2xl text-foreground sm:text-3xl">
                  Your Natal Alignment
                </h2>
              </div>
              {activeKundali ? (
                <p className="text-xs font-medium uppercase tracking-widest text-muted">
                  {activeKundali.dob} • {activeKundali.time}
                </p>
              ) : null}
            </div>

            {authLoading ? (
              <GlassCard className="py-10 text-sm text-muted">
                Checking your portal session...
              </GlassCard>
            ) : !user ? (
              <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-8">
                <Badge tone="periwinkle">Sign In Required</Badge>
                <p className="mt-4 font-serif text-xl leading-relaxed text-foreground sm:text-2xl">
                  Sign in with Google to generate your Kundali, inspect divisional charts, and
                  consult the AI Astrologer with your real chart data.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href="/login" variant="gold">
                    Sign In to Continue
                  </ButtonLink>
                </div>
              </GlassCard>
            ) : activeKundali ? (
              <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-8 lg:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge tone="gold">
                    <Star size={11} fill="currentColor" /> Active Kundali
                  </Badge>
                  <Link
                    href="/kundali"
                    className="text-xs font-semibold uppercase tracking-[0.16em] text-periwinkle hover:text-gold"
                  >
                    Switch / View Charts →
                  </Link>
                </div>

                <p className="mt-5 font-serif text-2xl leading-relaxed text-foreground sm:text-[28px]">
                  {activeKundali.name} —{" "}
                  <span className="text-gold">{activeKundali.lagna || "Sidereal"} Ascendant</span>
                  {activeKundali.moonSign ? `, Moon in ${activeKundali.moonSign}` : ""}
                  {activeKundali.nakshatra ? ` (${activeKundali.nakshatra} Nakshatra)` : ""}.
                </p>
                <p className="mt-2 text-sm text-foreground-variant">
                  Place of birth: {activeKundali.place}
                </p>

                <div className="mt-8 grid grid-cols-2 gap-6 border-t border-border-subtle pt-6 sm:grid-cols-3">
                  <div>
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                      Sun Sign
                    </p>
                    <p className="font-serif text-xl text-gold">
                      {activeKundali.sunSign || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                      Moon Sign
                    </p>
                    <p className="font-serif text-xl text-periwinkle">
                      {activeKundali.moonSign || "—"}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                      Active Dasha
                    </p>
                    <p className="font-serif text-xl text-foreground">
                      {activeKundali.activeDasha || "View Dasha"}
                    </p>
                  </div>
                </div>
              </GlassCard>
            ) : (
              <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-8">
                <Badge tone="gold">No Kundali Selected</Badge>
                <p className="mt-4 font-serif text-2xl leading-relaxed text-foreground">
                  Create your Vedic birth chart to unlock personalized D1–D60 charts, life
                  reports, and chart-grounded AI consultations.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <ButtonLink href="/kundali?tab=manage" variant="gold">
                    Create Your Kundali
                  </ButtonLink>
                  <ButtonLink href="/kundali?tab=matching" variant="ghost">
                    Open Matching
                  </ButtonLink>
                </div>
              </GlassCard>
            )}
          </section>

          {/* Sacred Services */}
          <section className="px-6 pt-12 sm:px-8 lg:px-0">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-serif text-2xl text-foreground sm:text-3xl">
                Sacred Services
              </h2>
              <Link
                href="/reports"
                className="text-xs font-semibold uppercase tracking-[0.16em] text-muted hover:text-gold"
              >
                Explore All
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {SACRED_SERVICES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="glass-card flex flex-col justify-between rounded-3xl p-6 transition-colors hover:bg-surface-elevated/80"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.accent}`}
                    >
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <div className="mt-4">
                      <h3 className="font-serif text-xl text-foreground">{item.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground-variant">
                        {item.description}
                      </p>
                    </div>
                    <ArrowRight className="mt-4 self-end text-gold" size={18} />
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Detailed Reports */}
          <section className="px-6 pt-12 pb-10 sm:px-8 lg:px-0">
            <div className="mb-5">
              <h2 className="font-serif text-2xl text-foreground sm:text-3xl">
                Detailed Reports
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Vedic domain blueprints generated directly from your persisted Kundali.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {REPORT_CARDS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="glass-card flex min-w-0 items-center gap-4 rounded-2xl p-4 transition-colors hover:bg-surface-elevated/80"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-elevated text-gold">
                      <Icon size={18} strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-serif text-base text-foreground sm:text-lg">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-muted">{item.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Desktop Right Rail Banner (Stitch Elite Prophecy Card) */}
        <aside className="px-6 pb-10 sm:px-8 lg:sticky lg:top-28 lg:w-80 lg:shrink-0 lg:px-0 lg:pt-10 xl:w-96">
          <GlassCard variant="hero" className="rounded-[2rem] p-7">
            <Badge tone="gold">Full Blueprint</Badge>
            <h3 className="mt-4 font-serif text-2xl text-foreground">
              Complete Vedic PDF Dossier
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-foreground-variant">
              Download your full multi-chapter Kundali synthesis, dashas, and yogas formatted for
              offline reflection.
            </p>
            <ButtonLink href="/reports?type=pdf" variant="primary" className="mt-6 w-full">
              Open Reports & PDF
            </ButtonLink>
          </GlassCard>
        </aside>
      </div>

      {/* Stitch Mobile/Tablet AI Oracle FAB */}
      <Link
        href="/chat"
        aria-label="Consult the Oracle"
        className="fixed right-5 bottom-24 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-on-gold glow-gold transition-transform duration-300 hover:scale-105 lg:right-10 lg:bottom-10"
      >
        <MessageSquare size={21} />
      </Link>
    </div>
  );
}
