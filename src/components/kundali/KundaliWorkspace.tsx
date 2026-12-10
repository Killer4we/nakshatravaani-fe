"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  Compass,
  HeartHandshake,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useKundali, type SavedKundaliRecord } from "@/contexts/KundaliContext";
import { adaptStrengthData } from "@/features/kundali/adapters/strength-adapter";
import { ArudhaPadasView } from "@/features/kundali/components/ArudhaPadasView";
import { AshtakavargaGrid } from "@/features/kundali/components/AshtakavargaGrid";
import { DashaTimeline } from "@/features/kundali/components/DashaTimeline";
import { ExtendedVedicPanel } from "@/features/kundali/components/ExtendedVedicPanel";
import { ReportNarrativePanel } from "@/features/reports/components/ReportNarrativePanel";
import { HouseStrengthChart } from "@/features/kundali/components/HouseStrengthChart";
import { PlanetStrengthChart } from "@/features/kundali/components/PlanetStrengthChart";
import { RemediesView } from "@/features/kundali/components/RemediesView";
import { extractMatchingSummary } from "@/features/reports/adapters/report-adapter";
import { ApiError } from "@/lib/api/client";
import { astroApi } from "@/lib/api/services";
import {
  DIVISIONAL_CHART_CODES,
  type AstroAnalysisKind,
  type DivisionalChartCode,
  type DivisionalChartResponse,
  type NativeGender,
} from "@/lib/api/types";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/Card";
import { FieldLabel, GhostInput, GhostSelect } from "@/components/ui/Field";
import { Badge, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/utils";

type KundaliTab = "charts" | "manage" | "matching";
type ChartSectionTab = "overview" | "dasha" | "strengths" | "extended";

const FEATURED_VARGAS: Array<{ code: "d1" | DivisionalChartCode; label: string }> = [
  { code: "d1", label: "D1 Rashi" },
  { code: "d9", label: "D9 Navamsa" },
  { code: "d10", label: "D10 Dasamsa" },
  { code: "d2", label: "D2 Hora" },
  { code: "d7", label: "D7 Saptamsa" },
  { code: "d12", label: "D12 Dwadasamsa" },
  { code: "d60", label: "D60 Shashtiamsa" },
];

const ANALYSIS_TABS: Array<{ kind: AstroAnalysisKind; label: string }> = [
  { kind: "general-yogas", label: "Yogas" },
  { kind: "arudha-padas", label: "Arudha Padas" },
  { kind: "remedies", label: "Remedies" },
];

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function asArray(val: unknown): unknown[] {
  return Array.isArray(val) ? val : [];
}

function formatDegree(val: unknown): string {
  return typeof val === "number" && Number.isFinite(val) ? `${val.toFixed(2)}°` : "—";
}

interface PartnerDraft {
  mode: "saved" | "new";
  savedId: string;
  name: string;
  dob: string;
  time: string;
  place: string;
  timezone: string;
}

function initialDraft(genderId: string, fallbackId = ""): PartnerDraft {
  return {
    mode: fallbackId ? "saved" : "new",
    savedId: fallbackId,
    name: "",
    dob: "",
    time: "",
    place: "",
    timezone: "",
  };
}

export function KundaliWorkspace() {
  const searchParams = useSearchParams();
  const qTab = searchParams.get("tab");
  const urlTab: KundaliTab =
    qTab === "matching" || qTab === "manage" ? qTab : "charts";
  const [tabOverride, setTabOverride] = useState<{ forUrl: string | null; value: KundaliTab } | null>(null);
  const tab: KundaliTab =
    tabOverride && tabOverride.forUrl === qTab ? tabOverride.value : urlTab;
  const setTab = (next: KundaliTab) => setTabOverride({ forUrl: qTab, value: next });

  const {
    kundalis,
    activeKundali,
    selectKundali,
    addKundali,
    removeKundali,
    chartStyle,
    setChartStyle,
  } = useKundali();

  // Create Kundali form state
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [time, setTime] = useState("");
  const [place, setPlace] = useState("");
  const [timezone, setTimezone] = useState("");
  const [gender, setGender] = useState<NativeGender>("M");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Charts & Vargas state
  const [chartSection, setChartSection] = useState<ChartSectionTab>("overview");
  const [selectedVarga, setSelectedVarga] = useState<"d1" | DivisionalChartCode>("d1");
  const [vargaData, setVargaData] = useState<DivisionalChartResponse | null>(null);
  const [vargaLoading, setVargaLoading] = useState(false);
  const [vargaError, setVargaError] = useState<string | null>(null);

  // Safe Blob ObjectURL for SVG rendering (never raw innerHTML)
  const [svgUrl, setSvgUrl] = useState<string | null>(null);
  const [svgLoading, setSvgLoading] = useState(false);

  // Analysis panel state
  const [analysisKind, setAnalysisKind] = useState<AstroAnalysisKind>("general-yogas");
  const [analysisData, setAnalysisData] = useState<Record<string, unknown> | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Matching (Guna Milan) state
  const [partnerA, setPartnerA] = useState<PartnerDraft>(() => initialDraft("M"));
  const [partnerB, setPartnerB] = useState<PartnerDraft>(() => initialDraft("F"));
  const [matchingResult, setMatchingResult] = useState<Record<string, unknown> | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchingError, setMatchingError] = useState<string | null>(null);
  const [matchedNames, setMatchedNames] = useState<{ a: string; b: string }>({
    a: "Partner I",
    b: "Partner II",
  });

  const effectivePartnerA: PartnerDraft =
    partnerA.savedId || kundalis.length === 0
      ? partnerA
      : { ...partnerA, mode: "saved", savedId: kundalis[0].id };
  const effectivePartnerB: PartnerDraft =
    partnerB.savedId || kundalis.length < 2
      ? partnerB
      : { ...partnerB, mode: "saved", savedId: kundalis[1].id };

  // Fetch divisional chart when selectedVarga != d1
  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      if (!activeKundali) {
        setVargaData(null);
        return;
      }
      if (selectedVarga === "d1") {
        setVargaData(activeKundali.data);
        setVargaError(null);
        return;
      }

      setVargaLoading(true);
      setVargaError(null);
      try {
        const res = await astroApi.generateDivisionalChart(selectedVarga, {
          kundali_id: activeKundali.id,
        });
        if (!cancelled) setVargaData(res);
      } catch (err) {
        if (!cancelled) {
          setVargaError(err instanceof ApiError ? err.message : "Failed to load divisional chart.");
        }
      } finally {
        if (!cancelled) setVargaLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeKundali, selectedVarga]);

  // Fetch backend SVG chart image safely via Blob URL
  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    void Promise.resolve().then(async () => {
      if (cancelled) return;
      if (!activeKundali) {
        setSvgUrl(null);
        return;
      }

      setSvgLoading(true);
      try {
        const svgText = await astroApi.generateChartImageSvg({
          kundali_id: activeKundali.id,
          style: chartStyle,
          title: `${activeKundali.name} (${selectedVarga.toUpperCase()})`,
        });
        if (cancelled) return;
        const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
        objectUrl = URL.createObjectURL(blob);
        setSvgUrl(objectUrl);
      } catch {
        if (!cancelled) setSvgUrl(null);
      } finally {
        if (!cancelled) setSvgLoading(false);
      }
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeKundali, chartStyle, selectedVarga]);

  // Fetch analysis (yogas / arudha-padas / remedies)
  useEffect(() => {
    let cancelled = false;
    if (!activeKundali || tab !== "charts") {
      return;
    }

    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setAnalysisLoading(true);
      setAnalysisError(null);
      try {
        const res = await astroApi.generateAnalysis(analysisKind, {
          kundali_id: activeKundali.id,
        });
        if (!cancelled) setAnalysisData(res);
      } catch (err) {
        if (!cancelled) {
          setAnalysisError(err instanceof ApiError ? err.message : "Failed to load analysis.");
        }
      } finally {
        if (!cancelled) setAnalysisLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [activeKundali, analysisKind, tab]);

  async function handleCreateKundali(e: FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const payload = {
        name: name.trim(),
        dob,
        time,
        place: place.trim(),
        timezone: timezone.trim() || undefined,
        gender,
      };
      const res = await astroApi.generateKundali(payload);
      const saved = addKundali(res, payload);
      if (!saved) {
        setCreateError("Kundali generated, but no kundali ID was returned by the service.");
        return;
      }
      setName("");
      setDob("");
      setTime("");
      setPlace("");
      setTimezone("");
      setSelectedVarga("d1");
      setTab("charts");
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : "Unable to generate Kundali.");
    } finally {
      setCreating(false);
    }
  }

  async function resolvePartnerKundaliId(
    draft: PartnerDraft,
    partnerGender: NativeGender,
  ): Promise<{ id: string; label: string }> {
    if (draft.mode === "saved" && draft.savedId) {
      const found = kundalis.find((k) => k.id === draft.savedId);
      return { id: draft.savedId, label: found?.name ?? "Saved Chart" };
    }
    const payload = {
      name: draft.name.trim(),
      dob: draft.dob,
      time: draft.time,
      place: draft.place.trim(),
      timezone: draft.timezone.trim() || undefined,
      gender: partnerGender,
    };
    const res = await astroApi.generateKundali(payload);
    const saved = addKundali(res, payload);
    if (!saved) {
      throw new Error(`Could not resolve Kundali ID for ${payload.name || "partner"}.`);
    }
    return { id: saved.id, label: saved.name };
  }

  async function handleRunMatching(e: FormEvent) {
    e.preventDefault();
    setMatchingError(null);
    setMatchingLoading(true);
    try {
      const [a, b] = await Promise.all([
        resolvePartnerKundaliId(effectivePartnerA, "M"),
        resolvePartnerKundaliId(effectivePartnerB, "F"),
      ]);
      const report = await astroApi.generateMatchingReport({
        kundali_id_1: a.id,
        kundali_id_2: b.id,
      });
      setMatchedNames({ a: a.label, b: b.label });
      setMatchingResult(report);
    } catch (err) {
      setMatchingError(
        err instanceof Error ? err.message : "Unable to compute Guna Milan matching report.",
      );
    } finally {
      setMatchingLoading(false);
    }
  }

  const displayedChart = vargaData ?? activeKundali?.data ?? null;
  const planetsObj = asRecord(displayedChart?.planets) ?? {};
  const planetEntries = Object.entries(planetsObj);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 pt-6 sm:px-8 lg:px-10">
      {/* Stitch Section Sub-Nav Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="scrollbar-none inline-flex max-w-full overflow-x-auto rounded-full border border-border-subtle bg-surface p-1.5">
          {(
            [
              { id: "charts", label: "Charts & Vargas", icon: Compass },
              { id: "manage", label: "Create & Manage", icon: Plus },
              { id: "matching", label: "Guna Milan Matching", icon: HeartHandshake },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all",
                tab === id
                  ? "bg-gold text-on-gold glow-gold"
                  : "text-muted hover:text-foreground",
              )}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {kundalis.length > 0 && activeKundali ? (
          <div className="flex items-center gap-3">
            <label htmlFor="active-kundali-select" className="text-[11px] uppercase tracking-[0.16em] text-muted">
              Active Chart
            </label>
            <select
              id="active-kundali-select"
              value={activeKundali.id}
              onChange={(e) => selectKundali(e.target.value)}
              className="rounded-full border border-gold/30 bg-surface px-4 py-2 text-xs font-medium text-foreground focus:border-gold focus:outline-none [color-scheme:dark]"
            >
              {kundalis.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} ({k.lagna || k.dob})
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {/* TAB 1: CHARTS & DIVISIONAL CHARTS (D1-D60) */}
      {tab === "charts" ? (
        !activeKundali ? (
          <EmptyState
            title="Create Your First Birth Chart"
            description="No Kundali exists in this profile yet. Generate your natal D1 chart to unlock D2–D60 divisional charts, SVG blueprints, and yoga analysis."
            action={
              <Button variant="gold" onClick={() => setTab("manage")}>
                <Plus size={15} /> Create Kundali
              </Button>
            }
          />
        ) : (
          <div className="space-y-8">
            {/* Hero Natal Summary Strip */}
            <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Badge tone="gold">
                    <Sparkles size={11} /> Active Blueprint
                  </Badge>
                  <h2 className="mt-3 font-serif text-3xl text-foreground">
                    {activeKundali.name}
                  </h2>
                  <p className="mt-1 text-sm text-foreground-variant">
                    {activeKundali.dob} at {activeKundali.time} • {activeKundali.place}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setChartStyle("north_indian")}
                    className={cn(
                      "rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.15em]",
                      chartStyle === "north_indian"
                        ? "border-gold/50 bg-gold/15 text-gold"
                        : "border-border-subtle text-muted hover:text-foreground",
                    )}
                  >
                    North Indian SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartStyle("south_indian")}
                    className={cn(
                      "rounded-full border px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.15em]",
                      chartStyle === "south_indian"
                        ? "border-gold/50 bg-gold/15 text-gold"
                        : "border-border-subtle text-muted hover:text-foreground",
                    )}
                  >
                    South Indian SVG
                  </button>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: "Lagna (Rising)", val: activeKundali.lagna || "—", cls: "text-gold" },
                  { label: "Moon Rashi", val: activeKundali.moonSign || "—", cls: "text-periwinkle" },
                  { label: "Sun Rashi", val: activeKundali.sunSign || "—", cls: "text-foreground" },
                  { label: "Nakshatra", val: activeKundali.nakshatra || "—", cls: "text-foreground" },
                ].map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-2xl bg-surface-elevated/70 p-4"
                  >
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
                      {tile.label}
                    </p>
                    <p className={cn("mt-1 font-serif text-lg", tile.cls)}>{tile.val}</p>
                  </div>
                ))}
              </div>
            </GlassCard>

            {/* Secondary Intelligence Sub-Navigation */}
            <div
              role="tablist"
              aria-label="Kundali intelligence sections"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { id: "overview", label: "Charts & Vargas", icon: Compass },
                  { id: "dasha", label: "Vimshottari Dasha", icon: Clock },
                  { id: "strengths", label: "Strengths & Ashtakavarga", icon: BarChart3 },
                  { id: "extended", label: "Extended Vedic", icon: Sparkles },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={chartSection === id}
                  onClick={() => setChartSection(id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition-colors",
                    chartSection === id
                      ? "border-periwinkle/50 bg-periwinkle/15 text-periwinkle"
                      : "border-border-subtle bg-surface text-muted hover:text-foreground",
                  )}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>

            {chartSection === "dasha" ? (
              <DashaTimeline rawKundali={activeKundali.data} kundaliId={activeKundali.id} />
            ) : null}

            {chartSection === "strengths" ? (
              <StrengthIntelligenceSection rawKundali={activeKundali.data} />
            ) : null}

            {chartSection === "extended" ? (
              <ExtendedVedicPanel rawKundali={activeKundali.data} />
            ) : null}

            {chartSection === "overview" ? (
              <>
                {/* Divisional Chart Selector (D1 - D60) */}
            <div className="flex flex-wrap items-center gap-2">
              {FEATURED_VARGAS.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setSelectedVarga(item.code)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-xs font-semibold tracking-wide transition-colors",
                    selectedVarga === item.code
                      ? "border-gold/50 bg-gold/15 text-gold"
                      : "border-border-subtle bg-surface text-muted hover:text-foreground",
                  )}
                >
                  {item.label}
                </button>
              ))}

              <select
                id="varga-select"
                name="varga"
                aria-label="All divisional charts"
                value={selectedVarga === "d1" ? "" : selectedVarga}
                onChange={(e) => {
                  const v = e.target.value as DivisionalChartCode;
                  if (v) setSelectedVarga(v);
                }}
                className="rounded-full border border-border-subtle bg-surface px-4 py-2 text-xs text-foreground-variant focus:border-gold focus:outline-none [color-scheme:dark]"
              >
                <option value="">All Vargas (D2–D60)...</option>
                {DIVISIONAL_CHART_CODES.map((code) => (
                  <option key={code} value={code}>
                    {code.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {vargaError ? <ErrorBanner message={vargaError} /> : null}

            {/* Chart SVG + Planetary Table Split Grid */}
            <div className="grid gap-6 lg:grid-cols-12">
              <GlassCard className="lg:col-span-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-serif text-xl text-foreground">
                    {selectedVarga.toUpperCase()} Chart Diagram
                  </h3>
                  <Badge tone="periwinkle">
                    {chartStyle === "north_indian" ? "North Indian" : "South Indian"}
                  </Badge>
                </div>

                {svgLoading || vargaLoading ? (
                  <LoadingState label="Rendering sacred geometry..." />
                ) : svgUrl ? (
                  <div className="overflow-hidden rounded-2xl bg-surface-lowest p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={svgUrl}
                      alt={`${activeKundali.name} ${selectedVarga.toUpperCase()} Vedic Chart`}
                      className="mx-auto h-auto w-full max-w-[360px]"
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl bg-surface-lowest p-6 text-center text-xs text-muted">
                    SVG diagram unavailable — verify Astro Engine (:8002) connection or inspect the
                    planetary table alongside.
                  </div>
                )}
              </GlassCard>

              <GlassCard className="lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-serif text-xl text-foreground">Planetary States</h3>
                  <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                    {selectedVarga.toUpperCase()} Sidereal Lahiri
                  </span>
                </div>

                {vargaLoading ? (
                  <LoadingState label="Calculating divisional longitudes..." />
                ) : planetEntries.length === 0 ? (
                  <p className="text-sm text-muted">No planetary positions returned for this chart.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border-subtle text-[10px] uppercase tracking-[0.16em] text-muted">
                          <th className="py-2.5 pr-4">Graha</th>
                          <th className="py-2.5 pr-4">Rashi</th>
                          <th className="py-2.5 pr-4">Degree</th>
                          <th className="py-2.5 pr-4">Nakshatra</th>
                          <th className="py-2.5">Dignity / State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {planetEntries.map(([planetName, raw]) => {
                          const p = asRecord(raw) ?? {};
                          const flags: string[] = [];
                          if (p.is_exalted) flags.push("Exalted");
                          if (p.is_debilitated) flags.push("Debilitated");
                          if (p.retro || p.retrograde) flags.push("Retro");
                          if (p.is_combust) flags.push("Combust");
                          const rashi = String(p.rashi ?? p.sign ?? "—");
                          const nak = typeof p.nakshatra === "string" ? p.nakshatra : "—";
                          return (
                            <tr key={planetName} className="text-foreground-variant">
                              <td className="py-3 pr-4 font-serif text-base text-foreground">
                                {planetName}
                              </td>
                              <td className="py-3 pr-4 text-gold">{rashi}</td>
                              <td className="py-3 pr-4 font-mono text-xs tabular-nums">
                                {formatDegree(p.degree_in_sign ?? p.degree)}
                              </td>
                              <td className="py-3 pr-4 text-xs">{nak}</td>
                              <td className="py-3 text-xs">
                                {flags.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {flags.map((f) => (
                                      <Badge
                                        key={f}
                                        tone={
                                          f === "Exalted"
                                            ? "gold"
                                            : f === "Debilitated" || f === "Combust"
                                              ? "danger"
                                              : "periwinkle"
                                        }
                                      >
                                        {f}
                                      </Badge>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-muted">Normal</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Yogas, Arudha Padas & Remedies */}
            <GlassCard>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-xl text-foreground">
                  Classical Chart Analysis
                </h3>
                <div className="flex flex-wrap gap-2">
                  {ANALYSIS_TABS.map((item) => (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => setAnalysisKind(item.kind)}
                      className={cn(
                        "rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em]",
                        analysisKind === item.kind
                          ? "border-periwinkle/40 bg-periwinkle/15 text-periwinkle"
                          : "border-border-subtle text-muted hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {analysisLoading ? (
                <LoadingState label="Computing Vedic yogas and significations..." />
              ) : analysisError ? (
                <ErrorBanner message={analysisError} />
              ) : (
                <AnalysisSummaryView kind={analysisKind} data={analysisData} />
              )}
            </GlassCard>
              </>
            ) : null}
          </div>
        )
      ) : null}

      {/* TAB 2: MANAGE & CREATE KUNDALI */}
      {tab === "manage" ? (
        <div className="grid gap-8 lg:grid-cols-12">
          <GlassCard variant="hero" className="rounded-[2rem] lg:col-span-6">
            <Badge tone="gold">New Birth Profile</Badge>
            <h2 className="mt-3 font-serif text-2xl text-foreground">
              Generate Sidereal Kundali
            </h2>
            <p className="mt-1.5 text-sm text-foreground-variant">
              Persists your chart with verified ownership to compute divisional charts and reports.
            </p>

            {createError ? <ErrorBanner message={createError} className="mt-5" /> : null}

            <form onSubmit={handleCreateKundali} className="mt-6 space-y-5">
              <div>
                <FieldLabel htmlFor="kundali-name">Full Name</FieldLabel>
                <GhostInput
                  id="kundali-name"
                  required
                  minLength={1}
                  maxLength={100}
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="kundali-dob">Date of Birth</FieldLabel>
                  <GhostInput
                    id="kundali-dob"
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="kundali-time">Time of Birth (24h)</FieldLabel>
                  <GhostInput
                    id="kundali-time"
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="kundali-place">Place of Birth</FieldLabel>
                <GhostInput
                  id="kundali-place"
                  required
                  minLength={2}
                  maxLength={200}
                  placeholder="City, State / Country (e.g. Mumbai, India)"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="kundali-gender">Gender</FieldLabel>
                  <GhostSelect
                    id="kundali-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value === "F" ? "F" : "M")}
                  >
                    <option value="M">Male (M)</option>
                    <option value="F">Female (F)</option>
                  </GhostSelect>
                </div>
                <div>
                  <FieldLabel htmlFor="kundali-tz">Timezone (Optional)</FieldLabel>
                  <GhostInput
                    id="kundali-tz"
                    placeholder="e.g. Asia/Kolkata"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" variant="gold" size="lg" loading={creating} className="w-full">
                <Sparkles size={15} /> Generate Kundali
              </Button>
            </form>
          </GlassCard>

          <div className="space-y-4 lg:col-span-6">
            <h3 className="font-serif text-2xl text-foreground">Saved Charts ({kundalis.length})</h3>
            {kundalis.length === 0 ? (
              <EmptyState
                title="No Saved Kundalis"
                description="Use the form to generate your first Kundali. Saved charts are scoped strictly to your signed-in Google account."
              />
            ) : (
              <div className="space-y-3">
                {kundalis.map((k) => {
                  const isCurrent = activeKundali?.id === k.id;
                  return (
                    <GlassCard
                      key={k.id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5",
                        isCurrent && "border-gold/40 bg-surface-elevated/80",
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="font-serif text-lg text-foreground">{k.name}</h4>
                          {isCurrent ? <Badge tone="gold">Active</Badge> : null}
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          {k.dob} • {k.time} • {k.place}
                        </p>
                        <p className="mt-1 text-xs text-foreground-variant">
                          {k.lagna ? `${k.lagna} Lagna` : ""}
                          {k.moonSign ? ` • ${k.moonSign} Moon` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          variant={isCurrent ? "ghost" : "primary"}
                          size="sm"
                          onClick={() => {
                            selectKundali(k.id);
                            setTab("charts");
                          }}
                        >
                          {isCurrent ? "Open" : "Select"}
                        </Button>
                        <button
                          type="button"
                          aria-label={`Remove ${k.name}`}
                          onClick={() => removeKundali(k.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle text-muted transition-colors hover:border-error/40 hover:text-error"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 3: STITCH KUNDALI MATCHING (GUNA MILAN) */}
      {tab === "matching" ? (
        <div className="space-y-8">
          <div className="text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-gold">
              Divine Synchronicity
            </p>
            <h2 className="mt-1 font-serif text-3xl text-foreground sm:text-4xl">
              Kundali Matching
            </h2>
          </div>

          {matchingError ? <ErrorBanner message={matchingError} /> : null}

          <form onSubmit={handleRunMatching} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <PartnerFormCard
                title="Male Partner Details"
                symbol="♂"
                accent="periwinkle"
                draft={effectivePartnerA}
                kundalis={kundalis}
                onChange={setPartnerA}
              />
              <PartnerFormCard
                title="Female Partner Details"
                symbol="♀"
                accent="gold"
                draft={effectivePartnerB}
                kundalis={kundalis}
                onChange={setPartnerB}
              />
            </div>

            <div className="flex flex-col items-center">
              <Button
                type="submit"
                variant="gold"
                size="lg"
                loading={matchingLoading}
                className="w-full max-w-md"
              >
                <Sparkles size={16} /> Calculate Guna Milan
              </Button>
              <p className="mt-3 max-w-md text-center text-xs italic text-muted">
                Evaluates 36-Guna Ashta Kuta compatibility, Nadi, Bhakut, and Manglik alignment
                through the Vedic calculation engine.
              </p>
            </div>
          </form>

          {matchingResult ? (
            <MatchingResultView
              result={matchingResult}
              partnerAName={matchedNames.a}
              partnerBName={matchedNames.b}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function PartnerFormCard({
  title,
  symbol,
  accent,
  draft,
  kundalis,
  onChange,
}: {
  title: string;
  symbol: string;
  accent: "periwinkle" | "gold";
  draft: PartnerDraft;
  kundalis: SavedKundaliRecord[];
  onChange: (next: PartnerDraft) => void;
}) {
  const accentText = accent === "gold" ? "text-gold" : "text-periwinkle";
  const pid = `partner-${accent}`;
  return (
    <GlassCard className="rounded-[2rem] p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h3 className={cn("font-serif text-xl", accentText)}>
          <span className="mr-2">{symbol}</span>
          {title}
        </h3>
        {kundalis.length > 0 ? (
          <div className="inline-flex rounded-full border border-border-subtle bg-surface-lowest p-1 text-[10px] font-semibold uppercase tracking-[0.14em]">
            <button
              type="button"
              onClick={() => onChange({ ...draft, mode: "saved" })}
              className={cn(
                "rounded-full px-3 py-1",
                draft.mode === "saved" ? "bg-surface-elevated text-foreground" : "text-muted",
              )}
            >
              Saved
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...draft, mode: "new" })}
              className={cn(
                "rounded-full px-3 py-1",
                draft.mode === "new" ? "bg-surface-elevated text-foreground" : "text-muted",
              )}
            >
              New Birth Data
            </button>
          </div>
        ) : null}
      </div>

      {draft.mode === "saved" && kundalis.length > 0 ? (
        <div>
          <FieldLabel htmlFor={`${pid}-saved`}>Select Saved Chart</FieldLabel>
          <GhostSelect
            id={`${pid}-saved`}
            name={`${pid}-saved`}
            value={draft.savedId}
            onChange={(e) => onChange({ ...draft, savedId: e.target.value })}
          >
            {kundalis.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name} ({k.dob} • {k.place})
              </option>
            ))}
          </GhostSelect>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor={`${pid}-name`}>Full Name</FieldLabel>
            <GhostInput
              id={`${pid}-name`}
              name={`${pid}-name`}
              required
              placeholder="Enter name"
              value={draft.name}
              onChange={(e) => onChange({ ...draft, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel htmlFor={`${pid}-dob`}>Date of Birth</FieldLabel>
              <GhostInput
                id={`${pid}-dob`}
                name={`${pid}-dob`}
                type="date"
                required
                value={draft.dob}
                onChange={(e) => onChange({ ...draft, dob: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel htmlFor={`${pid}-time`}>Time of Birth</FieldLabel>
              <GhostInput
                id={`${pid}-time`}
                name={`${pid}-time`}
                type="time"
                required
                value={draft.time}
                onChange={(e) => onChange({ ...draft, time: e.target.value })}
              />
            </div>
          </div>
          <div>
            <FieldLabel htmlFor={`${pid}-place`}>Place of Birth</FieldLabel>
            <GhostInput
              id={`${pid}-place`}
              name={`${pid}-place`}
              required
              minLength={2}
              placeholder="Search city or coordinates"
              value={draft.place}
              onChange={(e) => onChange({ ...draft, place: e.target.value })}
            />
          </div>
        </div>
      )}
    </GlassCard>
  );
}

function StrengthIntelligenceSection({ rawKundali }: { rawKundali: unknown }) {
  const strengths = adaptStrengthData(rawKundali);
  return (
    <div className="space-y-6">
      <PlanetStrengthChart
        items={strengths.planetStrengths}
        hasPartialShadbalaOnly={strengths.hasPartialShadbalaOnly}
        componentKeys={strengths.shadbalaComponentKeys}
      />
      <AshtakavargaGrid
        hasBav={strengths.hasBav}
        bavPlanets={strengths.bavPlanets}
        bavRows={strengths.bavRows}
        hasSav={strengths.hasSav}
        savRows={strengths.savRows}
        savTotal={strengths.savTotal}
        savMax={strengths.savMax}
      />
      <HouseStrengthChart houses={strengths.houseRows} />
    </div>
  );
}

function MatchingResultView({
  result,
  partnerAName,
  partnerBName,
}: {
  result: Record<string, unknown>;
  partnerAName: string;
  partnerBName: string;
}) {
  const match = extractMatchingSummary(result);
  const pct =
    match.maxScore > 0 ? Math.max(0, Math.min(100, (match.totalScore / match.maxScore) * 100)) : 0;
  const strokeDash = 2 * Math.PI * 66;
  const strokeOffset = strokeDash * (1 - pct / 100);

  return (
    <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-10">
      <div className="flex flex-col items-center text-center">
        {/* Stitch Circular Gold Progress Ring */}
        <div className="relative flex h-44 w-44 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 156 156">
            <circle
              cx="78"
              cy="78"
              r="66"
              fill="none"
              stroke="rgba(188,199,222,0.14)"
              strokeWidth="6"
            />
            <circle
              cx="78"
              cy="78"
              r="66"
              fill="none"
              stroke="#e1c296"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={strokeDash}
              strokeDashoffset={strokeOffset}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <p className="font-serif text-4xl text-foreground tabular-nums">
              {match.totalScore}
              <span className="text-lg text-gold">/{match.maxScore}</span>
            </p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted">
              Compatibility Score
            </p>
          </div>
        </div>

        <h3 className="mt-4 font-serif text-2xl italic text-gold sm:text-3xl">{match.verdict}</h3>
        {match.verdictReason ? (
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-periwinkle">
            {match.verdictReason}
          </p>
        ) : null}
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-foreground-variant">
          {match.summary}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {match.matchingId ? (
            <ButtonLink
              href={`/chat?matching_id=${encodeURIComponent(match.matchingId)}`}
              variant="gold"
              size="md"
            >
              <MessageCircle size={15} /> Consult Oracle About This Match
            </ButtonLink>
          ) : (
            <p className="text-xs text-muted">
              No persisted matching ID was returned — compatibility chat is unavailable for unsaved match results.
            </p>
          )}
        </div>
      </div>

      {/* Partner Comparison & Manglik Pills */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {[
          { label: "Partner I", name: partnerAName, manglik: match.personAManglik },
          { label: "Partner II", name: partnerBName, manglik: match.personBManglik },
        ].map((p) => (
          <div
            key={p.label}
            className="flex flex-col items-center rounded-2xl bg-surface/80 p-5 text-center"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {p.label}
            </p>
            <p className="mt-1 font-serif text-xl text-foreground">{p.name}</p>
            <div className="mt-3">
              {p.manglik ? (
                <Badge tone="danger">
                  <AlertTriangle size={11} /> Manglik Dosha Present
                </Badge>
              ) : (
                <Badge tone="gold">
                  <CheckCircle2 size={11} /> Non-Manglik
                </Badge>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Classical Deal-Breaker Filter Statuses */}
      {match.filterDetails.length > 0 ? (
        <div className="mt-8">
          <h4 className="mb-3 font-serif text-lg uppercase tracking-[0.12em] text-foreground">
            Vedic Deal-Breaker Filters
          </h4>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {match.filterDetails.map((f) => (
              <div key={f.key} className="rounded-2xl bg-surface/80 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{f.title}</span>
                  <Badge tone={f.passed === false ? "danger" : "gold"}>
                    {f.passed === false ? "Flagged" : "Cleared"}
                  </Badge>
                </div>
                {f.reason ? (
                  <p className="mt-2 text-xs leading-relaxed text-muted">{f.reason}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Multi-Layer Compatibility Breakdown */}
      {match.layers.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="font-serif text-lg uppercase tracking-[0.12em] text-foreground">
              Compatibility Layers
            </h4>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
              {match.layers.length} Weighted Dimensions
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {match.layers.map((layer) => {
              const barPct =
                layer.percentage ??
                (layer.score !== null && layer.maxScore
                  ? Math.min(100, (layer.score / layer.maxScore) * 100)
                  : 0);
              return (
                <div key={layer.layerKey} className="rounded-2xl bg-surface/80 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-serif text-base text-foreground">{layer.layerName}</span>
                    <span className="font-mono font-semibold text-gold tabular-nums">
                      {layer.score !== null ? layer.score : "—"}
                      {layer.maxScore !== null ? `/${layer.maxScore}` : ""}
                    </span>
                  </div>
                  {layer.summary ? (
                    <p className="mt-1.5 text-xs text-foreground-variant">{layer.summary}</p>
                  ) : null}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-highest">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-periwinkle to-gold"
                      style={{ width: `${Math.max(0, Math.min(100, barPct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Ashta Kuta 2x4 Breakdown Grid (when legacy kutas are supplied) */}
      {match.legacyKutas.length > 0 ? (
        <div className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="font-serif text-lg uppercase tracking-[0.12em] text-foreground">
              Ashta Kuta Breakdown
            </h4>
            <span className="text-[10px] uppercase tracking-[0.18em] text-muted">
              {match.legacyKutas.length} Sacred Metrics
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {match.legacyKutas.map((item) => {
              const barPct = item.max > 0 ? Math.min(100, (item.score / item.max) * 100) : 0;
              const barColor =
                barPct >= 75
                  ? "bg-gold"
                  : barPct >= 40
                    ? "bg-periwinkle"
                    : "bg-error";
              return (
                <div key={item.name} className="rounded-2xl bg-surface/80 p-4">
                  <div className="flex items-center justify-between text-[11px] uppercase tracking-wider">
                    <span className="text-muted">{item.name}</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {item.score}/{item.max}
                    </span>
                  </div>
                  <p className="mt-2 truncate font-serif text-sm text-foreground">
                    {item.note || (barPct >= 50 ? "Harmonious" : "Caution")}
                  </p>
                  <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-surface-highest">
                    <div className={cn("h-full rounded-full", barColor)} style={{ width: `${barPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {match.matchingId ? (
        <ReportNarrativePanel reportType="matching" recordId={match.matchingId} />
      ) : null}
    </GlassCard>
  );
}

function AnalysisSummaryView({
  kind,
  data,
}: {
  kind: AstroAnalysisKind;
  data: Record<string, unknown> | null;
}) {
  if (!data) {
    return <p className="text-sm text-muted">No data available.</p>;
  }

  if (kind === "general-yogas") {
    const rawYogas =
      asRecord(data.yogas) ?? asRecord(data.general_yogas) ?? asRecord(data.categories) ?? data;
    const entries = Object.entries(rawYogas).filter(
      ([k]) => k !== "meta" && k !== "kundali_id" && k !== "owner_uid",
    );
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {entries.slice(0, 12).map(([key, val]) => {
          const items = asArray(val);
          return (
            <div key={key} className="rounded-2xl bg-surface-elevated/60 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold">
                {key.replace(/_/g, " ")}
              </p>
              {items.length > 0 ? (
                <ul className="mt-2 space-y-1 text-xs text-foreground-variant">
                  {items.slice(0, 5).map((item, idx) => (
                    <li key={idx}>
                      {typeof item === "string"
                        ? item
                        : String((asRecord(item)?.name ?? asRecord(item)?.description ?? JSON.stringify(item)))}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-foreground-variant">
                  {typeof val === "string" ? val : JSON.stringify(val)}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (kind === "arudha-padas") {
    return <ArudhaPadasView data={data} />;
  }

  if (kind === "remedies") {
    return <RemediesView data={data} />;
  }

  const cleanEntries = Object.entries(data).filter(
    ([k]) => k !== "meta" && k !== "kundali_id" && k !== "owner_uid",
  );
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {cleanEntries.slice(0, 10).map(([key, val]) => (
        <div key={key} className="rounded-2xl bg-surface-elevated/60 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
            {key.replace(/_/g, " ")}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-foreground-variant break-words">
            {typeof val === "string" || typeof val === "number"
              ? String(val)
              : JSON.stringify(val)}
          </p>
        </div>
      ))}
    </div>
  );
}
