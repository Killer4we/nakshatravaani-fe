import { getPlanetGlyph } from "./dasha-adapter";
import type { UnknownSectionEntry } from "@/features/reports/adapters/report-adapter";

export interface ArudhaPadaItem {
  code: string;
  house: number | null;
  houseSign: string | null;
  arudhaSign: string | null;
  lord: string | null;
  lordSign: string | null;
  distance: number | null;
  rule: string | null;
}

export interface UpapadaSummary {
  arudhaSign: string | null;
  house: number | null;
  houseSign: string | null;
  lord: string | null;
  lordSign: string | null;
  upapadaLord: string | null;
  upapadaLordDignity: string | null;
  secondFromUpapada: string | null;
  secondFromUpapadaLord: string | null;
  rule: string | null;
}

export interface NormalizedArudhaPadas {
  available: boolean;
  padas: ArudhaPadaItem[];
  upapada: UpapadaSummary | null;
  unknownSections: UnknownSectionEntry[];
}

export interface AfflictedPlanetItem {
  planet: string;
  glyph: string;
  severity: string | null;
  severityScore: number | null;
  strength: number | null;
  house: number | null;
  reasons: string[];
}

export interface RemedyItem {
  rank: number | null;
  planet: string;
  glyph: string;
  severity: string | null;
  wearingType: string | null;
  wearingNote: string | null;
  functionalRole: string | null;
  gem: string | null;
  gemAlt: string | null;
  mantra: string | null;
  charity: string | null;
  fasting: string | null;
  shantiPuja: string | null;
  isMahaDasha: boolean | null;
  isAntarDasha: boolean | null;
  priority: number | null;
}

export interface GemConflictItem {
  gem1: string;
  gem2: string;
  reason: string | null;
  advice: string | null;
}

export interface NormalizedRemedies {
  available: boolean;
  lagnaSign: string | null;
  lagnaLord: string | null;
  yogakaraka: string | null;
  currentDasha: { maha: string | null; antar: string | null; pratyar: string | null } | null;
  summary: {
    totalAfflicted: number | null;
    severeCount: number | null;
    moderateCount: number | null;
    mildCount: number | null;
  } | null;
  afflictedPlanets: AfflictedPlanetItem[];
  priorityRemedies: RemedyItem[];
  gemRecommendations: RemedyItem[];
  gemConflicts: GemConflictItem[];
  generalAdvice: string[];
  unknownSections: UnknownSectionEntry[];
}

const IGNORED_TECHNICAL = new Set(["meta", "kundali_id", "owner_uid"]);

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function readString(val: unknown): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readNumber(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function readBoolean(val: unknown): boolean | null {
  return typeof val === "boolean" ? val : null;
}

function readStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((x) => (typeof x === "string" ? x.trim() : ""))
    .filter((x) => x.length > 0);
}

function humanize(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function collectUnknown(
  root: Record<string, unknown>,
  consumed: Set<string>,
): UnknownSectionEntry[] {
  const out: UnknownSectionEntry[] = [];
  for (const [k, v] of Object.entries(root)) {
    if (IGNORED_TECHNICAL.has(k) || consumed.has(k)) continue;
    if (v === undefined || v === null) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0) {
      continue;
    }
    out.push({ key: k, title: humanize(k), value: v });
  }
  return out;
}

function parsePadaOrder(code: string, house: number | null): number {
  if (house !== null) return house;
  const match = /^A(\d+)$/i.exec(code.trim());
  return match ? Number(match[1]) : 999;
}

export function adaptArudhaPadas(raw: unknown): NormalizedArudhaPadas {
  const root = asRecord(raw);
  if (!root) {
    return { available: false, padas: [], upapada: null, unknownSections: [] };
  }

  const consumed = new Set<string>(["arudha_padas", "upapada"]);
  const rawPadas = asRecord(root.arudha_padas);
  const padas: ArudhaPadaItem[] = [];

  if (rawPadas) {
    for (const [code, val] of Object.entries(rawPadas)) {
      const rec = asRecord(val);
      if (!rec) continue;
      padas.push({
        code,
        house: readNumber(rec.house),
        houseSign: readString(rec.house_sign),
        arudhaSign: readString(rec.arudha_sign),
        lord: readString(rec.lord),
        lordSign: readString(rec.lord_sign),
        distance: readNumber(rec.distance),
        rule: readString(rec.rule),
      });
    }
    padas.sort((a, b) => parsePadaOrder(a.code, a.house) - parsePadaOrder(b.code, b.house));
  }

  const upRec = asRecord(root.upapada);
  const upapada: UpapadaSummary | null = upRec
    ? {
        arudhaSign: readString(upRec.arudha_sign),
        house: readNumber(upRec.house),
        houseSign: readString(upRec.house_sign),
        lord: readString(upRec.lord),
        lordSign: readString(upRec.lord_sign),
        upapadaLord: readString(upRec.upapada_lord),
        upapadaLordDignity: readString(upRec.upapada_lord_dignity),
        secondFromUpapada: readString(upRec.second_from_upapada),
        secondFromUpapadaLord: readString(upRec.second_from_upapada_lord),
        rule: readString(upRec.rule),
      }
    : null;

  return {
    available: padas.length > 0 || upapada !== null,
    padas,
    upapada,
    unknownSections: collectUnknown(root, consumed),
  };
}

function parseRemedyList(rawList: unknown): RemedyItem[] {
  if (!Array.isArray(rawList)) return [];
  const items: RemedyItem[] = [];
  for (const entry of rawList) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const planet = readString(rec.planet);
    if (!planet) continue;
    items.push({
      rank: readNumber(rec.rank),
      planet,
      glyph: getPlanetGlyph(planet),
      severity: readString(rec.severity ?? rec.affliction_severity),
      wearingType: readString(rec.wearing_type),
      wearingNote: readString(rec.wearing_note),
      functionalRole: readString(rec.functional_role),
      gem: readString(rec.gem),
      gemAlt: readString(rec.gem_alt),
      mantra: readString(rec.mantra),
      charity: readString(rec.charity),
      fasting: readString(rec.fasting),
      shantiPuja: readString(rec.shanti_puja),
      isMahaDasha: readBoolean(rec.is_maha_dasha),
      isAntarDasha: readBoolean(rec.is_antar_dasha),
      priority: readNumber(rec.priority),
    });
  }
  return items;
}

export function adaptRemedies(raw: unknown): NormalizedRemedies {
  const root = asRecord(raw);
  if (!root) {
    return {
      available: false,
      lagnaSign: null,
      lagnaLord: null,
      yogakaraka: null,
      currentDasha: null,
      summary: null,
      afflictedPlanets: [],
      priorityRemedies: [],
      gemRecommendations: [],
      gemConflicts: [],
      generalAdvice: [],
      unknownSections: [],
    };
  }

  const consumed = new Set<string>([
    "lagna_sign",
    "lagna_lord",
    "yogakaraka",
    "current_dasha",
    "summary",
    "afflicted_planets",
    "priority_remedies",
    "gem_recommendations",
    "gem_conflicts",
    "general_advice",
  ]);

  const sumRec = asRecord(root.summary);
  const dashaRec = asRecord(root.current_dasha);

  const afflictedPlanets: AfflictedPlanetItem[] = [];
  if (Array.isArray(root.afflicted_planets)) {
    for (const item of root.afflicted_planets) {
      const rec = asRecord(item);
      if (!rec) continue;
      const planet = readString(rec.planet);
      if (!planet) continue;
      afflictedPlanets.push({
        planet,
        glyph: getPlanetGlyph(planet),
        severity: readString(rec.severity),
        severityScore: readNumber(rec.severity_score),
        strength: readNumber(rec.strength),
        house: readNumber(rec.house),
        reasons: readStringArray(rec.reasons),
      });
    }
  }

  const gemConflicts: GemConflictItem[] = [];
  if (Array.isArray(root.gem_conflicts)) {
    for (const item of root.gem_conflicts) {
      const rec = asRecord(item);
      if (!rec) continue;
      const gem1 = readString(rec.gem_1);
      const gem2 = readString(rec.gem_2);
      if (!gem1 || !gem2) continue;
      gemConflicts.push({
        gem1,
        gem2,
        reason: readString(rec.reason),
        advice: readString(rec.advice),
      });
    }
  }

  const priorityRemedies = parseRemedyList(root.priority_remedies);
  const gemRecommendations = parseRemedyList(root.gem_recommendations);
  const generalAdvice = readStringArray(root.general_advice);

  return {
    available:
      afflictedPlanets.length > 0 ||
      priorityRemedies.length > 0 ||
      gemRecommendations.length > 0 ||
      generalAdvice.length > 0,
    lagnaSign: readString(root.lagna_sign ?? sumRec?.lagna_sign),
    lagnaLord: readString(root.lagna_lord ?? sumRec?.lagna_lord),
    yogakaraka: readString(root.yogakaraka ?? sumRec?.yogakaraka),
    currentDasha: dashaRec
      ? {
          maha: readString(dashaRec.maha),
          antar: readString(dashaRec.antar),
          pratyar: readString(dashaRec.pratyar ?? dashaRec.pratyantar),
        }
      : null,
    summary: sumRec
      ? {
          totalAfflicted: readNumber(sumRec.total_afflicted),
          severeCount: readNumber(sumRec.severe_count),
          moderateCount: readNumber(sumRec.moderate_count),
          mildCount: readNumber(sumRec.mild_count),
        }
      : null,
    afflictedPlanets,
    priorityRemedies,
    gemRecommendations,
    gemConflicts,
    generalAdvice,
    unknownSections: collectUnknown(root, consumed),
  };
}
