"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge, ErrorBanner, LoadingState } from "@/components/ui/States";
import { ApiError } from "@/lib/api/client";
import { astroApi } from "@/lib/api/services";
import type {
  NarrativeLanguage,
  NarrativeStyleMode,
  NarrativeTargetType,
  ReportNarrativeResponse,
} from "@/lib/api/types";

interface ReportNarrativePanelProps {
  reportType: NarrativeTargetType;
  recordId: string;
}

const LANGUAGE_LABELS: Array<{ value: NarrativeLanguage; label: string }> = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "hinglish", label: "Hinglish" },
];

const STYLE_LABELS: Array<{ value: NarrativeStyleMode; label: string }> = [
  { value: "plain_english", label: "Plain English" },
  { value: "with_astrology", label: "With Astrology" },
];

export function ReportNarrativePanel({ reportType, recordId }: ReportNarrativePanelProps) {
  const [language, setLanguage] = useState<NarrativeLanguage>("en");
  const [styleMode, setStyleMode] = useState<NarrativeStyleMode>("plain_english");
  const [narrative, setNarrative] = useState<ReportNarrativeResponse | null>(null);
  const [checkingCache, setCheckingCache] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      setNarrative(null);
      setError(null);
      setCheckingCache(true);
      try {
        const res =
          reportType === "matching"
            ? await astroApi.getMatchingNarrative(recordId, {
                language,
                style_mode: styleMode,
              })
            : await astroApi.getReportNarrative(reportType, recordId, {
                language,
                style_mode: styleMode,
              });
        if (!cancelled) {
          setNarrative(res);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setNarrative(null);
        } else {
          setError(
            err instanceof ApiError
              ? err.message
              : "Could not check saved AI interpretation right now.",
          );
        }
      } finally {
        if (!cancelled) setCheckingCache(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [reportType, recordId, language, styleMode]);

  async function handleGenerate(regenerate: boolean) {
    setGenerating(true);
    setError(null);
    try {
      const payload = { language, style_mode: styleMode };
      const res =
        reportType === "matching"
          ? regenerate
            ? await astroApi.regenerateMatchingNarrative(recordId, payload)
            : await astroApi.generateMatchingNarrative(recordId, payload)
          : regenerate
            ? await astroApi.regenerateReportNarrative(reportType, recordId, payload)
            : await astroApi.generateReportNarrative(reportType, recordId, payload);
      setNarrative(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "AI narrative generation is temporarily unavailable. Your deterministic report above remains intact.",
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="mt-8 border-t border-border-subtle pt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="periwinkle">AI Interpretation</Badge>
            {narrative ? (
              <Badge tone={narrative.cache_hit ? "neutral" : "gold"}>
                {narrative.cache_hit ? "Cached" : `Generated • v${narrative.regeneration_seq}`}
              </Badge>
            ) : null}
          </div>
          <h4 className="mt-2 font-serif text-xl text-foreground">
            Persisted Narrative Reading
          </h4>
          <p className="mt-0.5 text-xs text-muted">
            Interprets only this saved deterministic report without altering scores or calculations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Narrative Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as NarrativeLanguage)}
            className="rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-foreground focus:border-gold focus:outline-none [color-scheme:dark]"
          >
            {LANGUAGE_LABELS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Narrative Style"
            value={styleMode}
            onChange={(e) => setStyleMode(e.target.value as NarrativeStyleMode)}
            className="rounded-full border border-border-subtle bg-surface px-3 py-1.5 text-xs text-foreground focus:border-gold focus:outline-none [color-scheme:dark]"
          >
            {STYLE_LABELS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          {narrative ? (
            <Button
              variant="ghost"
              size="sm"
              loading={generating}
              onClick={() => void handleGenerate(true)}
            >
              <RefreshCw size={14} /> Regenerate
            </Button>
          ) : (
            <Button
              variant="gold"
              size="sm"
              loading={generating}
              disabled={checkingCache}
              onClick={() => void handleGenerate(false)}
            >
              <Sparkles size={14} /> Generate AI Interpretation
            </Button>
          )}
        </div>
      </div>

      {checkingCache && !narrative ? (
        <LoadingState label="Checking saved narrative cache..." />
      ) : null}

      {generating && !narrative ? (
        <LoadingState label="Synthesizing interpretation from saved report..." />
      ) : null}

      {error ? (
        <div className="space-y-3">
          <ErrorBanner message={error} />
          <Button
            variant="ghost"
            size="sm"
            loading={generating}
            onClick={() => void handleGenerate(Boolean(narrative))}
          >
            Retry Narrative
          </Button>
        </div>
      ) : null}

      {narrative ? (
        <div className="space-y-4 rounded-2xl border border-periwinkle/20 bg-surface/60 p-5">
          <div>
            <h5 className="font-serif text-lg text-foreground">
              {narrative.narrative.headline}
            </h5>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground-variant">
              {narrative.narrative.summary}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold">
                Deterministic Report Facts
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground-variant">
                {narrative.narrative.deterministic_facts.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-periwinkle">
                Astrological Interpretation
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground-variant">
                {narrative.narrative.astrological_interpretation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-300">
                Practical Guidance
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-foreground-variant">
                {narrative.narrative.practical_guidance.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Uncertainty & Limitations
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted">
                {narrative.narrative.uncertainty_and_limitations.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-3 text-[11px] text-muted">
            <span>Model: {narrative.model_id}</span>
            <span>Prompt: {narrative.prompt_version}</span>
            <span>Policy: {narrative.safety_policy_version}</span>
            <span>
              Tokens: {narrative.token_usage.prompt_tokens}/{narrative.token_usage.completion_tokens}
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
