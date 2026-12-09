"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { UnknownSectionEntry } from "@/features/reports/adapters/report-adapter";

function renderUnknownValue(val: unknown): string {
  if (typeof val === "string") return val;
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
}

export function UnknownSectionsFallback({
  sections,
}: {
  sections: UnknownSectionEntry[];
}) {
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  if (sections.length === 0) return null;

  return (
    <section className="space-y-3 border-t border-border-subtle pt-5">
      <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
        Additional Report Telemetry
      </h4>
      <div className="grid gap-3 sm:grid-cols-2">
        {sections.map((section) => {
          const isScalar =
            typeof section.value === "string" ||
            typeof section.value === "number" ||
            typeof section.value === "boolean";
          const isOpen = expandedKey === section.key;

          return (
            <div
              key={section.key}
              className="min-w-0 rounded-2xl border border-border-subtle bg-surface/75 p-4"
            >
              {isScalar ? (
                <>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
                    {section.title}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground-variant break-words">
                    {String(section.value)}
                  </p>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedKey(isOpen ? null : section.key)}
                    className="flex w-full items-center justify-between gap-2 text-left"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-periwinkle">
                      {section.title}
                    </span>
                    {isOpen ? (
                      <ChevronDown size={14} className="shrink-0 text-gold" />
                    ) : (
                      <ChevronRight size={14} className="shrink-0 text-muted" />
                    )}
                  </button>
                  {isOpen ? (
                    <pre className="mt-3 max-h-60 overflow-auto rounded-xl bg-surface-lowest p-3 font-mono text-[11px] leading-relaxed text-foreground-variant whitespace-pre-wrap break-words">
                      {renderUnknownValue(section.value)}
                    </pre>
                  ) : (
                    <p className="mt-1.5 text-xs text-muted">
                      {Array.isArray(section.value)
                        ? `${section.value.length} structured item(s) — expand to inspect`
                        : "Structured data available — expand to inspect"}
                    </p>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
