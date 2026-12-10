"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Compass,
  Download,
  GraduationCap,
  Heart,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useKundali } from "@/contexts/KundaliContext";
import { CareerReportView } from "@/features/reports/components/CareerReportView";
import { DomainReportView } from "@/features/reports/components/DomainReportView";
import { MarriageReportView } from "@/features/reports/components/MarriageReportView";
import { ReportNarrativePanel } from "@/features/reports/components/ReportNarrativePanel";
import { ApiError } from "@/lib/api/client";
import { astroApi, orchestratorReportsApi } from "@/lib/api/services";
import {
  NARRATIVE_ENABLED_DOMAIN_TYPES,
  type AstroDomainReportType,
  type OrchestratorReportType,
} from "@/lib/api/types";
import { Button, ButtonLink } from "@/components/ui/Button";
import { GlassCard } from "@/components/ui/Card";
import { Badge, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/utils";

const DOMAIN_REPORT_CATALOG: Array<{
  type: AstroDomainReportType;
  title: string;
  subtitle: string;
  chip: string;
  icon: typeof BookOpen;
}> = [
  {
    type: "marriage",
    title: "Marriage Report",
    subtitle: "7th house alignment, Navamsha strength & timing",
    chip: "UNION",
    icon: HeartHandshake,
  },
  {
    type: "career",
    title: "Career & Business",
    subtitle: "10th house, D10 Dasamsa & profession verdict",
    chip: "FINANCE",
    icon: Briefcase,
  },
  {
    type: "wealth",
    title: "Wealth & Prosperity",
    subtitle: "Dhana yogas, asset growth & financial trajectory",
    chip: "GROWTH",
    icon: Wallet,
  },
  {
    type: "education",
    title: "Educational Report",
    subtitle: "Mercury-Jupiter intellect & academic milestones",
    chip: "WISDOM",
    icon: GraduationCap,
  },
  {
    type: "loyalty",
    title: "Loyalty Report",
    subtitle: "Trust depth, emotional stability & commitment",
    chip: "BOND",
    icon: ShieldCheck,
  },
  {
    type: "health",
    title: "Health & Vitality",
    subtitle: "Ayurvedic planetary balance & vulnerable zones",
    chip: "VITALITY",
    icon: Heart,
  },
  {
    type: "children",
    title: "Progeny & Children",
    subtitle: "5th house, D7 Saptamsa & family outlook",
    chip: "FAMILY",
    icon: Users,
  },
  {
    type: "spirituality",
    title: "Spirituality & Moksha",
    subtitle: "9th/12th houses, Ketu & contemplative path",
    chip: "DHARMA",
    icon: Sparkles,
  },
  {
    type: "life-overview",
    title: "Overall Life Report",
    subtitle: "Complete karmic overview across domains",
    chip: "SYNTHESIS",
    icon: Compass,
  },
];

const AI_REPORT_CATALOG: Array<{
  type: OrchestratorReportType;
  title: string;
  subtitle: string;
}> = [
  { type: "career", title: "AI Career Dossier", subtitle: "Markdown synthesis grounded in your snapshot" },
  { type: "relationship", title: "AI Relationship Dossier", subtitle: "Emotional patterns & partnership synthesis" },
  { type: "forecast", title: "AI Transit Forecast", subtitle: "Dasha-modulated directional guidance" },
  { type: "compatibility", title: "AI Compatibility Dossier", subtitle: "Relational archetypes & dynamics" },
];

export function ReportsWorkspace() {
  const searchParams = useSearchParams();
  const { kundalis, activeKundali, selectKundali } = useKundali();

  const [selectedKind, setSelectedKind] = useState<
    | { source: "domain"; type: AstroDomainReportType; title: string }
    | { source: "ai"; type: OrchestratorReportType; title: string }
    | null
  >(null);

  const [reportPayload, setReportPayload] = useState<Record<string, unknown> | null>(null);
  const [aiMarkdown, setAiMarkdown] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [domainPdfLoading, setDomainPdfLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openDomainReport(
    type: AstroDomainReportType,
    title: string,
    options?: { forceRecompute?: boolean },
  ) {
    if (!activeKundali) {
      setError("Create or select an active Kundali first before generating a report.");
      return;
    }
    setSelectedKind({ source: "domain", type, title });
    setLoading(true);
    setError(null);
    setAiMarkdown(null);
    try {
      let res: Record<string, unknown> | null = null;
      if (!options?.forceRecompute) {
        try {
          const hist = await astroApi.getKundaliHistory(activeKundali.id);
          const backendType = type === "life-overview" ? "life_overview" : type;
          const existing = hist.reports.find((r) => r.report_type === backendType && r.record_id);
          if (existing?.record_id) {
            res = await astroApi.getSavedDomainReport(type, existing.record_id);
          }
        } catch {
          res = null;
        }
      }
      if (!res) {
        res = await astroApi.generateDomainReport(type, { kundali_id: activeKundali.id });
      }
      setReportPayload(res);
    } catch (err) {
      setReportPayload(null);
      setError(err instanceof ApiError ? err.message : "Failed to generate domain report.");
    } finally {
      setLoading(false);
    }
  }

  async function openAiReport(type: OrchestratorReportType, title: string) {
    if (!activeKundali) {
      setError("Create or select an active Kundali first before generating an AI dossier.");
      return;
    }
    setSelectedKind({ source: "ai", type, title });
    setLoading(true);
    setError(null);
    setReportPayload(null);
    try {
      const res = await orchestratorReportsApi.generate(type, { kundali_id: activeKundali.id });
      setAiMarkdown(res.content);
    } catch (err) {
      setAiMarkdown(null);
      if (err instanceof ApiError && err.status === 404) {
        setError(
          "Your chart identity snapshot was not found on the intelligence service. Create a fresh Kundali under /kundali first.",
        );
      } else {
        setError(err instanceof ApiError ? err.message : "Failed to generate AI dossier.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf() {
    if (!activeKundali) {
      setError("Select or create an active Kundali before downloading the PDF blueprint.");
      return;
    }
    setPdfLoading(true);
    setError(null);
    try {
      const blob = await astroApi.generateFullReportPdf({ kundali_id: activeKundali.id });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${activeKundali.name.replace(/\s+/g, "_").toLowerCase()}_vedic_blueprint.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to generate PDF blueprint.");
    } finally {
      setPdfLoading(false);
    }
  }

  function extractSavedRecordId(payload: Record<string, unknown> | null): string | null {
    if (!payload) return null;
    if (typeof payload.record_id === "string" && payload.record_id.trim()) {
      return payload.record_id.trim();
    }
    const meta = payload.meta;
    if (meta && typeof meta === "object" && !Array.isArray(meta)) {
      const id = (meta as Record<string, unknown>)._id;
      if (typeof id === "string" && id.trim()) return id.trim();
    }
    return null;
  }

  async function handleDownloadSavedReportPdf(type: AstroDomainReportType, recordId: string) {
    setDomainPdfLoading(true);
    setError(null);
    try {
      const blob = await astroApi.getSavedDomainReportPdf(type, recordId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${type}_${recordId}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to download saved report PDF.");
    } finally {
      setDomainPdfLoading(false);
    }
  }

  useEffect(() => {
    const qType = searchParams.get("type");
    if (!qType || !activeKundali) return;
    const matched = DOMAIN_REPORT_CATALOG.find((item) => item.type === qType);
    if (!matched) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        void openDomainReport(matched.type, matched.title);
      }
    });
    return () => {
      cancelled = true;
    };
    // Only auto-open when route query param changes for current chart
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, activeKundali?.id]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 pt-6 sm:px-8 lg:px-10">
      {/* Stitch Editorial Header + Active Kundali Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold">
            Deciphering Your Cosmic Blueprint
          </p>
          <h2 className="mt-1 font-serif text-3xl text-foreground sm:text-4xl">
            Celestial Reports
          </h2>
        </div>

        {kundalis.length > 0 && activeKundali ? (
          <div className="flex items-center gap-3">
            <label htmlFor="reports-kundali" className="text-[11px] uppercase tracking-[0.16em] text-muted">
              For Chart
            </label>
            <select
              id="reports-kundali"
              value={activeKundali.id}
              onChange={(e) => selectKundali(e.target.value)}
              className="rounded-full border border-gold/30 bg-surface px-4 py-2 text-xs text-foreground focus:border-gold focus:outline-none [color-scheme:dark]"
            >
              {kundalis.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name} ({k.dob})
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      {!activeKundali ? (
        <EmptyState
          title="No Active Kundali Found"
          description="Reports are calculated from your saved D1 birth chart. Create a Kundali first to unlock all 9 domain blueprints, AI dossiers, and PDF downloads."
          action={
            <ButtonLink href="/kundali?tab=manage" variant="gold">
              Create Your Kundali
            </ButtonLink>
          }
        />
      ) : (
        <>
          {/* Stitch Hero Elite Card — Full PDF Blueprint */}
          <GlassCard variant="hero" className="rounded-[2rem] p-7 sm:p-9">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <Badge tone="gold">Elite Blueprint</Badge>
                <h3 className="mt-4 font-serif text-2xl text-foreground sm:text-3xl">
                  Complete Vedic Report PDF
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground-variant">
                  A comprehensive multi-section dossier combining {activeKundali.name}&apos;s D1
                  natal positions, Navamsha alignments, planetary strengths, and active Dasha windows.
                </p>
              </div>
              <Button
                variant="gold"
                size="lg"
                loading={pdfLoading}
                onClick={handleDownloadPdf}
                className="w-full shrink-0 md:w-auto"
              >
                <Download size={16} /> Download Full Blueprint
              </Button>
            </div>
          </GlassCard>

          {error ? <ErrorBanner message={error} /> : null}

          {/* Selected Report Detail View (Stitch Marriage Report Detailed View style) */}
          {selectedKind ? (
            <GlassCard variant="hero" className="rounded-[2rem] p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <div>
                  <Badge tone={selectedKind.source === "ai" ? "periwinkle" : "gold"}>
                    {selectedKind.source === "ai" ? "AI Synthesis Dossier" : "Vedic Domain Report"}
                  </Badge>
                  <h3 className="mt-2 font-serif text-2xl text-foreground sm:text-3xl">
                    {selectedKind.title}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {selectedKind.source === "domain" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={loading}
                      onClick={() =>
                        void openDomainReport(selectedKind.type, selectedKind.title, {
                          forceRecompute: true,
                        })
                      }
                    >
                      <RefreshCw size={13} /> Refresh Report
                    </Button>
                  ) : null}
                  {selectedKind.source === "domain" &&
                  extractSavedRecordId(reportPayload) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={domainPdfLoading}
                      onClick={() => {
                        const rid = extractSavedRecordId(reportPayload);
                        if (rid) void handleDownloadSavedReportPdf(selectedKind.type, rid);
                      }}
                    >
                      <Download size={14} /> Report PDF
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" onClick={() => setSelectedKind(null)}>
                    Close Viewer
                  </Button>
                </div>
              </div>

              {loading ? (
                <LoadingState label={`Synthesizing ${selectedKind.title}...`} />
              ) : aiMarkdown ? (
                <div className="space-y-4 font-serif text-base leading-relaxed text-foreground-variant whitespace-pre-wrap">
                  {aiMarkdown}
                </div>
              ) : reportPayload && selectedKind.source === "domain" ? (
                <>
                  {selectedKind.type === "marriage" ? (
                    <MarriageReportView payload={reportPayload} />
                  ) : selectedKind.type === "career" ? (
                    <CareerReportView payload={reportPayload} />
                  ) : (
                    <DomainReportView
                      reportType={selectedKind.type}
                      payload={reportPayload}
                    />
                  )}
                  {(() => {
                    const savedId = extractSavedRecordId(reportPayload);
                    const narrativeEnabled = (
                      NARRATIVE_ENABLED_DOMAIN_TYPES as readonly string[]
                    ).includes(selectedKind.type);
                    return savedId && narrativeEnabled ? (
                      <ReportNarrativePanel
                        reportType={selectedKind.type}
                        recordId={savedId}
                      />
                    ) : null;
                  })()}
                </>
              ) : null}
            </GlassCard>
          ) : null}

          {/* Stitch Reports Hub Cards Grid */}
          <section className="space-y-4">
            <h3 className="font-serif text-2xl text-foreground">Vedic Domain Reports</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DOMAIN_REPORT_CATALOG.map((item) => {
                const Icon = item.icon;
                const active =
                  selectedKind?.source === "domain" && selectedKind.type === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => openDomainReport(item.type, item.title)}
                    className={cn(
                      "glass-card group flex flex-col justify-between rounded-3xl p-6 text-left transition-all duration-300 hover:bg-surface-elevated/80",
                      active && "border-gold/50 bg-surface-elevated/90",
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-elevated text-gold">
                          <Icon size={20} strokeWidth={1.75} />
                        </span>
                        <ArrowUpRight
                          size={18}
                          className="text-muted transition-colors group-hover:text-gold"
                        />
                      </div>
                      <h4 className="mt-4 font-serif text-xl text-foreground">{item.title}</h4>
                      <p className="mt-1.5 text-sm leading-relaxed text-foreground-variant">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="mt-5">
                      <Badge tone="neutral">{item.chip}</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Orchestrator Markdown Dossiers (Stage 2.4 Snapshot Contract) */}
          <section className="space-y-4 pb-6">
            <div>
              <h3 className="font-serif text-2xl text-foreground">AI Synthesis Dossiers</h3>
              <p className="mt-1 text-sm text-muted">
                Generated from your verified Astrological Identity Snapshot in the orchestrator.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {AI_REPORT_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => openAiReport(item.type, item.title)}
                  className="glass-card group flex flex-col justify-between rounded-3xl p-5 text-left transition-all hover:border-periwinkle/35 hover:bg-surface-elevated/80"
                >
                  <div>
                    <Badge tone="periwinkle">AI Narrative</Badge>
                    <h4 className="mt-3 font-serif text-lg text-foreground">{item.title}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{item.subtitle}</p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-gold">
                    Read Dossier <ArrowUpRight size={13} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
