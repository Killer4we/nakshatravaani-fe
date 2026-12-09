export interface UnknownSectionEntry {
  key: string;
  title: string;
  value: unknown;
}

export interface EvidenceTagMap {
  adds: string[];
  subs: string[];
}

export interface MarriageModuleScore {
  key: string;
  title: string;
  score: number | null;
  max: number | null;
  adjustment: number | null;
  note: string | null;
  evidence: EvidenceTagMap;
}

export interface InterpretiveStressFactors {
  score: number | null;
  max: number | null;
  label: string | null;
  factors: string[];
}

export interface NormalizedMarriageReport {
  score: number | null;
  maxScore: number;
  label: string | null;
  gender: string | null;
  postMarriageOutlook: string | null;
  dashaFavorable: boolean | null;
  yogaBonus: number | null;
  strengthAreas: string[];
  weakAreas: string[];
  riskFactors: string[];
  yogasPositive: string[];
  yogasNegative: string[];
  seventhHouse: {
    sign: string | null;
    lord: string | null;
    lordHouse: number | null;
    lordDignity: string | null;
    planetsInH7: string[];
    strength: number | null;
    sav: number | null;
    kujaDoshaPresent: boolean | null;
    kujaDoshaCancelled: boolean | null;
    kujaDoshaReasons: string[];
    kartariNote: string | null;
  } | null;
  navamsa: {
    d9H7Sign: string | null;
    d9H7Lord: string | null;
    d9Venus: string | null;
    darakaraka: string | null;
    darakarakaD1House: number | null;
    darakarakaD9House: number | null;
  } | null;
  upapada: {
    house: number | null;
    sign: string | null;
    lord: string | null;
    secondHouse: number | null;
    secondLord: string | null;
    ulPlanets: string[];
    ul2Planets: string[];
  } | null;
  venus: {
    house: number | null;
    rashi: string | null;
    nakshatra: string | null;
    dignity: string | null;
    combust: boolean | null;
    retro: boolean | null;
  } | null;
  jupiter: {
    house: number | null;
    rashi: string | null;
    dignity: string | null;
    aspectsH7: boolean | null;
    aspectsVenus: boolean | null;
  } | null;
  moon: {
    house: number | null;
    rashi: string | null;
    nakshatra: string | null;
    dignity: string | null;
  } | null;
  saturn: {
    house: number | null;
    rashi: string | null;
    dignity: string | null;
    aspectsH7: boolean | null;
  } | null;
  dashaTiming: {
    activeMaha: string | null;
    activeAntar: string | null;
    activePratyantar: string | null;
    moduleScore: number | null;
    importantPlanets: string[];
  } | null;
  interpretiveStressFactors: InterpretiveStressFactors | null;
  modules: MarriageModuleScore[];
  unknownSections: UnknownSectionEntry[];
}

export interface CareerModuleScore {
  key: string;
  title: string;
  score: number | null;
  max: number | null;
}

export interface NormalizedCareerReport {
  overallScore: number | null;
  maxScore: number;
  careerStrength: string | null;
  archetype: string | null;
  archetypeTag: string | null;
  archetypeExplanation: string | null;
  archetypeSignals: string[];
  scoreContext: string | null;
  narrativeSummary: string | null;
  professionDomains: string[];
  businessVsService: {
    verdict: string | null;
    confidence: string | null;
    businessScore: number | null;
    serviceScore: number | null;
    differential: number | null;
    hasBothScores: boolean;
    keyFactors: string[];
  } | null;
  modules: CareerModuleScore[];
  tenthHouse: {
    sign: string | null;
    lord: string | null;
    lordHouse: number | null;
    lordStrength: number | null;
    lordDignity: string | null;
    houseSav: number | null;
    houseStrengthLabel: string | null;
    planetsIn10th: string[];
  } | null;
  amatyakaraka: {
    planet: string | null;
    sign: string | null;
    house: number | null;
    strength: number | null;
    dignity: string | null;
  } | null;
  supportHouses: Array<{
    houseKey: string;
    label: string | null;
    lord: string | null;
    lordStrength: number | null;
    sav: number | null;
    strengthLabel: string | null;
  }>;
  d10Analysis: {
    available: boolean;
    lagnaSign: string | null;
    lagnaLord: string | null;
    tenthHouseSign: string | null;
    tenthHouseLord: string | null;
    confirmsD1: boolean | null;
    yogaCount: number | null;
    positiveYogas: number | null;
    negativeYogas: number | null;
    planetStrengths: Array<{ planet: string; strength: number }>;
  } | null;
  dashaTiming: {
    available: boolean;
    mahadasha: string | null;
    antardasha: string | null;
    quality: string | null;
    reason: string | null;
    upcomingPeak: {
      planet: string | null;
      antardasha: string | null;
      start: string | null;
      end: string | null;
      isActive: boolean | null;
      reason: string | null;
    } | null;
    breakthroughConditions: string[];
  } | null;
  strengths: string[];
  challenges: string[];
  remediesHint: string[];
  unknownSections: UnknownSectionEntry[];
}

export interface DomainModuleRow {
  name: string;
  score: number | null;
  max: number | null;
  notes: string[];
}

export interface DomainYogaItem {
  name: string;
  type: string | null;
  description: string | null;
}

export interface HealthExtras {
  ayurvedicDosha: {
    primaryDosha: string | null;
    description: string | null;
    scores: Array<{ name: string; score: number; pct: number | null }>;
  } | null;
  vulnerableAreas: Array<{
    source: string | null;
    sign: string | null;
    bodyArea: string;
    reason: string | null;
  }>;
  marakaAnalysis: {
    riskLevel: string | null;
    riskScore: number | null;
    notes: string[];
  } | null;
  longevity: {
    classification: string | null;
    classicalBasis: string | null;
  } | null;
}

export interface ChildrenExtras {
  beejaSphuta: { sign: string | null; longitude: number | null; interpretation: string | null } | null;
  kshetraSphuta: { sign: string | null; longitude: number | null; interpretation: string | null } | null;
}

export interface LoyaltyExtras {
  behavioralLoyaltyPct: number | null;
  loyaltyAfterMarriageScore: number | null;
  loyaltyAfterMarriageLabel: string | null;
  contextNote: string | null;
  ethicalNote: string | null;
  dimensions: Array<{
    key: string;
    title: string;
    score: number | null;
    max: number | null;
    pct: number | null;
    label: string | null;
  }>;
}

export interface LifeOverviewExtras {
  domainScores: Array<{
    domain: string;
    score: number | null;
    maxScore: number | null;
    percentage: number | null;
    label: string | null;
  }>;
  themes: Array<{ theme: string; description: string; domains: string[] }>;
  subReportsAvailable: string[];
}

export interface NormalizedDomainReport {
  reportType: string;
  score: number | null;
  maxScore: number | null;
  label: string | null;
  narrative: string | null;
  strengths: string[];
  challenges: string[];
  modules: DomainModuleRow[];
  yogas: DomainYogaItem[];
  dChartsUsed: Array<{ chart: string; used: boolean }>;
  healthExtras: HealthExtras | null;
  childrenExtras: ChildrenExtras | null;
  loyaltyExtras: LoyaltyExtras | null;
  lifeOverviewExtras: LifeOverviewExtras | null;
  unknownSections: UnknownSectionEntry[];
}

export interface MatchingLayerItem {
  layerKey: string;
  layerName: string;
  score: number | null;
  maxScore: number | null;
  weight: number | null;
  percentage: number | null;
  summary: string | null;
  factors: string[];
}

export interface MatchingFilterItem {
  key: string;
  title: string;
  passed: boolean | null;
  reason: string | null;
}

export interface NormalizedMatchingReport {
  matchingId: string | null;
  totalScore: number;
  maxScore: number;
  percentage: number | null;
  verdict: string;
  verdictReason: string | null;
  summary: string;
  filtersPassed: boolean | null;
  failedFilters: string[];
  filterDetails: MatchingFilterItem[];
  layers: MatchingLayerItem[];
  legacyKutas: Array<{ name: string; score: number; max: number; note: string }>;
  personAManglik: boolean;
  personBManglik: boolean;
}

const IGNORED_TECHNICAL_KEYS = new Set([
  "meta",
  "kundali_id",
  "owner_uid",
  "owner_uid_1",
  "owner_uid_2",
  "kundali_id_1",
  "kundali_id_2",
  "llm_context",
  "_id",
  "report_type",
]);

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
    .map((item) => {
      if (typeof item === "string") return item.trim();
      const rec = asRecord(item);
      if (rec) {
        return (
          readString(rec.name) ??
          readString(rec.title) ??
          readString(rec.description) ??
          readString(rec.theme) ??
          ""
        );
      }
      return "";
    })
    .filter((item) => item.length > 0);
}

function humanizeKey(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function collectUnknownSections(
  root: Record<string, unknown>,
  consumedKeys: Set<string>,
): UnknownSectionEntry[] {
  const unknown: UnknownSectionEntry[] = [];
  for (const [key, value] of Object.entries(root)) {
    if (IGNORED_TECHNICAL_KEYS.has(key) || consumedKeys.has(key)) continue;
    if (value === undefined || value === null) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 0) {
      continue;
    }
    unknown.push({
      key,
      title: humanizeKey(key),
      value,
    });
  }
  return unknown;
}

function readEvidenceMap(rec: Record<string, unknown>): EvidenceTagMap {
  const addsRec = asRecord(rec.adds);
  const subsRec = asRecord(rec.subs);
  return {
    adds: addsRec ? Object.keys(addsRec).map(humanizeKey) : [],
    subs: subsRec ? Object.keys(subsRec).map(humanizeKey) : [],
  };
}

export function adaptMarriageReport(rawPayload: unknown): NormalizedMarriageReport {
  const root = asRecord(rawPayload) ?? {};
  const consumed = new Set<string>(["summary", "breakdown", "details"]);

  const summary = asRecord(root.summary) ?? {};
  const details = asRecord(root.details) ?? {};
  const breakdown = asRecord(root.breakdown) ?? {};

  const dvRec = asRecord(summary.divorce_vulnerability ?? details.divorce_vulnerability);
  const interpretiveStressFactors: InterpretiveStressFactors | null = dvRec
    ? {
        score: readNumber(dvRec.score),
        max: readNumber(dvRec.max),
        label: readString(dvRec.label),
        factors: readStringArray(dvRec.factors),
      }
    : null;

  const h7Rec = asRecord(details.seventh_house);
  const kujaRec = asRecord(h7Rec?.kuja_dosha);
  const kartariRec = asRecord(h7Rec?.kartari);
  let kartariNote: string | null = null;
  if (kartariRec?.shubhakartari) kartariNote = "Shubhakartari Yoga encloses H7";
  else if (kartariRec?.papakartari) kartariNote = "Papakartari influence around H7";

  const seventhHouse = h7Rec
    ? {
        sign: readString(h7Rec.sign),
        lord: readString(h7Rec.lord),
        lordHouse: readNumber(h7Rec.lord_house),
        lordDignity: readString(h7Rec.lord_dignity),
        planetsInH7: readStringArray(h7Rec.planets_in_h7),
        strength: readNumber(h7Rec.strength),
        sav: readNumber(h7Rec.sav),
        kujaDoshaPresent: readBoolean(kujaRec?.present),
        kujaDoshaCancelled: readBoolean(kujaRec?.cancelled),
        kujaDoshaReasons: readStringArray(kujaRec?.cancel_reasons),
        kartariNote,
      }
    : null;

  const navRec = asRecord(details.navamsa);
  const navamsa = navRec
    ? {
        d9H7Sign: readString(navRec.d9_h7_sign),
        d9H7Lord: readString(navRec.d9_h7_lord),
        d9Venus: readString(navRec.d9_venus),
        darakaraka: readString(navRec.darakaraka),
        darakarakaD1House: readNumber(navRec.darakaraka_d1_house),
        darakarakaD9House: readNumber(navRec.darakaraka_d9_house),
      }
    : null;

  const ulRec = asRecord(details.upapada);
  const upapada = ulRec
    ? {
        house: readNumber(ulRec.upapada_house),
        sign: readString(ulRec.upapada_sign),
        lord: readString(ulRec.upapada_lord),
        secondHouse: readNumber(ulRec.ul_2nd_house),
        secondLord: readString(ulRec.ul_2nd_lord),
        ulPlanets: readStringArray(ulRec.ul_planets),
        ul2Planets: readStringArray(ulRec.ul2_planets),
      }
    : null;

  const venRec = asRecord(details.venus);
  const venus = venRec
    ? {
        house: readNumber(venRec.venus_house),
        rashi: readString(venRec.venus_rashi),
        nakshatra: readString(venRec.venus_nakshatra),
        dignity: readString(venRec.venus_dignity),
        combust: readBoolean(venRec.venus_combust),
        retro: readBoolean(venRec.venus_retro),
      }
    : null;

  const jupRec = asRecord(details.jupiter);
  const jupiter = jupRec
    ? {
        house: readNumber(jupRec.jupiter_house),
        rashi: readString(jupRec.jupiter_rashi),
        dignity: readString(jupRec.jupiter_dignity),
        aspectsH7: readBoolean(jupRec.jupiter_aspects_h7),
        aspectsVenus: readBoolean(jupRec.jupiter_aspects_venus),
      }
    : null;

  const moonRec = asRecord(details.moon);
  const moon = moonRec
    ? {
        house: readNumber(moonRec.moon_house),
        rashi: readString(moonRec.moon_rashi),
        nakshatra: readString(moonRec.moon_nakshatra),
        dignity: readString(moonRec.moon_dignity),
      }
    : null;

  const satRec = asRecord(details.saturn);
  const saturn = satRec
    ? {
        house: readNumber(satRec.saturn_house),
        rashi: readString(satRec.saturn_rashi),
        dignity: readString(satRec.saturn_dignity),
        aspectsH7: readBoolean(satRec.saturn_aspects_h7),
      }
    : null;

  const dashaRec = asRecord(details.dasha);
  const activeDashaRec = asRecord(dashaRec?.active);
  const dashaTiming = dashaRec
    ? {
        activeMaha: readString(activeDashaRec?.maha),
        activeAntar: readString(activeDashaRec?.antar),
        activePratyantar: readString(activeDashaRec?.pratyantar),
        moduleScore: readNumber(dashaRec.module_score),
        importantPlanets: readStringArray(dashaRec.important_planets),
      }
    : null;

  const modules: MarriageModuleScore[] = [];
  for (const [key, val] of Object.entries(breakdown)) {
    const rec = asRecord(val);
    if (!rec) continue;
    modules.push({
      key,
      title: humanizeKey(key),
      score: readNumber(rec.score),
      max: readNumber(rec.max),
      adjustment: readNumber(rec.adj),
      note: readString(rec.note),
      evidence: readEvidenceMap(rec),
    });
  }

  return {
    score: readNumber(summary.score ?? root.score ?? root.overall_score),
    maxScore: readNumber(root.max_score) ?? 100,
    label: readString(summary.label ?? root.label),
    gender: readString(summary.gender),
    postMarriageOutlook: readString(
      summary.post_marriage_outlook ?? navRec?.post_marriage_outlook,
    ),
    dashaFavorable: readBoolean(summary.dasha_favorable ?? dashaRec?.dasha_favorable),
    yogaBonus: readNumber(summary.yoga_bonus),
    strengthAreas: readStringArray(summary.strength_areas),
    weakAreas: readStringArray(summary.weak_areas),
    riskFactors: readStringArray(summary.risk_factors),
    yogasPositive: readStringArray(summary.yogas_positive),
    yogasNegative: readStringArray(summary.yogas_negative),
    seventhHouse,
    navamsa,
    upapada,
    venus,
    jupiter,
    moon,
    saturn,
    dashaTiming,
    interpretiveStressFactors,
    modules,
    unknownSections: collectUnknownSections(root, consumed),
  };
}

export function adaptCareerReport(rawPayload: unknown): NormalizedCareerReport {
  const root = asRecord(rawPayload) ?? {};
  const consumed = new Set<string>([
    "overall_score",
    "max_score",
    "career_strength",
    "profession_domains",
    "business_vs_service",
    "module_breakdown",
    "d1_analysis",
    "d10_analysis",
    "dasha_timing",
    "narrative",
  ]);

  const narrativeRec = asRecord(root.narrative);
  const bvsRec = asRecord(root.business_vs_service);
  const bScore = readNumber(bvsRec?.business_score);
  const sScore = readNumber(bvsRec?.service_score);

  const businessVsService = bvsRec
    ? {
        verdict: readString(bvsRec.verdict),
        confidence: readString(bvsRec.confidence),
        businessScore: bScore,
        serviceScore: sScore,
        differential: readNumber(bvsRec.differential),
        hasBothScores: bScore !== null && sScore !== null,
        keyFactors: readStringArray(bvsRec.key_factors),
      }
    : null;

  const modulesRec = asRecord(root.module_breakdown);
  const modules: CareerModuleScore[] = [];
  if (modulesRec) {
    for (const [key, val] of Object.entries(modulesRec)) {
      const mRec = asRecord(val);
      if (!mRec) continue;
      modules.push({
        key,
        title: humanizeKey(key),
        score: readNumber(mRec.score),
        max: readNumber(mRec.max),
      });
    }
  }

  const d1Rec = asRecord(root.d1_analysis);
  const h10Rec = asRecord(d1Rec?.tenth_house);
  const tenthHouse = h10Rec
    ? {
        sign: readString(h10Rec.sign),
        lord: readString(h10Rec.lord),
        lordHouse: readNumber(h10Rec.lord_house),
        lordStrength: readNumber(h10Rec.lord_strength),
        lordDignity: readString(h10Rec.lord_dignity),
        houseSav: readNumber(h10Rec.house_sav),
        houseStrengthLabel: readString(h10Rec.house_strength_label),
        planetsIn10th: readStringArray(h10Rec.planets_in_10th),
      }
    : null;

  const amkRec = asRecord(d1Rec?.amatyakaraka);
  const amatyakaraka = amkRec
    ? {
        planet: readString(amkRec.planet),
        sign: readString(amkRec.sign),
        house: readNumber(amkRec.house),
        strength: readNumber(amkRec.strength),
        dignity: readString(amkRec.dignity),
      }
    : null;

  const supportRec = asRecord(d1Rec?.support_houses);
  const supportHouses: NormalizedCareerReport["supportHouses"] = [];
  if (supportRec) {
    for (const [houseKey, val] of Object.entries(supportRec)) {
      const shRec = asRecord(val);
      if (!shRec) continue;
      supportHouses.push({
        houseKey,
        label: readString(shRec.label),
        lord: readString(shRec.lord),
        lordStrength: readNumber(shRec.lord_strength),
        sav: readNumber(shRec.sav),
        strengthLabel: readString(shRec.strength_label),
      });
    }
  }

  const d10Rec = asRecord(root.d10_analysis);
  const d10StrengthsRec = asRecord(d10Rec?.d10_career_planet_strengths);
  const planetStrengths: Array<{ planet: string; strength: number }> = [];
  if (d10StrengthsRec) {
    for (const [p, v] of Object.entries(d10StrengthsRec)) {
      const num = readNumber(v);
      if (num !== null) planetStrengths.push({ planet: p, strength: num });
    }
  }
  const d10Analysis = d10Rec
    ? {
        available: readBoolean(d10Rec.available) ?? false,
        lagnaSign: readString(d10Rec.lagna_sign),
        lagnaLord: readString(d10Rec.lagna_lord),
        tenthHouseSign: readString(d10Rec.tenth_house_sign),
        tenthHouseLord: readString(d10Rec.tenth_house_lord),
        confirmsD1: readBoolean(d10Rec.d10_confirms_d1),
        yogaCount: readNumber(d10Rec.d10_yoga_count),
        positiveYogas: readNumber(d10Rec.d10_positive_yogas),
        negativeYogas: readNumber(d10Rec.d10_negative_yogas),
        planetStrengths,
      }
    : null;

  const dashaRec = asRecord(root.dasha_timing);
  const peakPeriodRec = asRecord(narrativeRec?.peak_period);
  const upcomingRec = asRecord(peakPeriodRec?.upcoming_peak);
  const dashaTiming = dashaRec
    ? {
        available: readBoolean(dashaRec.available) ?? false,
        mahadasha: readString(dashaRec.mahadasha),
        antardasha: readString(dashaRec.antardasha),
        quality: readString(dashaRec.quality),
        reason: readString(dashaRec.reason),
        upcomingPeak: upcomingRec
          ? {
              planet: readString(upcomingRec.planet),
              antardasha: readString(upcomingRec.antardasha),
              start: readString(upcomingRec.start),
              end: readString(upcomingRec.end),
              isActive: readBoolean(upcomingRec.is_active),
              reason: readString(upcomingRec.reason),
            }
          : null,
        breakthroughConditions: readStringArray(peakPeriodRec?.breakthrough_conditions),
      }
    : null;

  return {
    overallScore: readNumber(root.overall_score ?? root.score),
    maxScore: readNumber(root.max_score) ?? 100,
    careerStrength: readString(root.career_strength),
    archetype: readString(narrativeRec?.career_archetype),
    archetypeTag: readString(narrativeRec?.archetype_tag),
    archetypeExplanation: readString(narrativeRec?.archetype_explanation),
    archetypeSignals: readStringArray(narrativeRec?.archetype_key_signals),
    scoreContext: readString(narrativeRec?.score_context),
    narrativeSummary:
      readString(narrativeRec?.summary) ?? readString(root.narrative),
    professionDomains: readStringArray(root.profession_domains),
    businessVsService,
    modules,
    tenthHouse,
    amatyakaraka,
    supportHouses,
    d10Analysis,
    dashaTiming,
    strengths: readStringArray(narrativeRec?.strengths),
    challenges: readStringArray(narrativeRec?.challenges),
    remediesHint: readStringArray(narrativeRec?.remedies_hint),
    unknownSections: collectUnknownSections(root, consumed),
  };
}

export function adaptDomainReport(
  reportType: string,
  rawPayload: unknown,
): NormalizedDomainReport {
  const root = asRecord(rawPayload) ?? {};
  const consumed = new Set<string>([
    "score",
    "overall_score",
    "composite_score",
    "max_score",
    "label",
    "composite_label",
    "narrative",
    "modules",
    "d_charts_used",
    "dhana_yogas",
    "health_yogas",
    "knowledge_yogas",
    "putra_yogas",
    "spiritual_yogas",
    "vulnerable_areas",
    "ayurvedic_dosha",
    "maraka_analysis",
    "longevity",
    "fertility_sphuta",
    "summary",
    "domain_scores",
    "themes",
    "sub_reports_available",
    "sub_reports",
  ]);

  const summaryRec = asRecord(root.summary);
  const score = readNumber(
    root.score ??
      root.overall_score ??
      root.composite_score ??
      summaryRec?.overall_score ??
      summaryRec?.score,
  );
  const maxScore = readNumber(root.max_score) ?? (score !== null ? 100 : null);
  const label = readString(
    root.label ??
      root.composite_label ??
      summaryRec?.overall_label ??
      summaryRec?.label,
  );

  const rawNarrative = root.narrative;
  let narrative: string | null = readString(rawNarrative);
  const narrativeRec = asRecord(rawNarrative);
  let strengths = readStringArray(narrativeRec?.strengths);
  let challenges = readStringArray(narrativeRec?.challenges);

  if (summaryRec && strengths.length === 0) {
    strengths = readStringArray(summaryRec.strength_areas);
  }
  if (summaryRec && challenges.length === 0) {
    challenges = readStringArray(summaryRec.risk_factors);
  }
  if (!narrative && summaryRec) {
    narrative = readString(summaryRec.context_note);
  }

  const modules: DomainModuleRow[] = [];
  if (Array.isArray(root.modules)) {
    for (const item of root.modules) {
      const mRec = asRecord(item);
      if (!mRec) continue;
      const name = readString(mRec.name ?? mRec.module);
      if (!name) continue;
      const notes =
        readStringArray(mRec.notes).length > 0
          ? readStringArray(mRec.notes)
          : readStringArray(mRec.analysis);
      modules.push({
        name,
        score: readNumber(mRec.score),
        max: readNumber(mRec.max),
        notes,
      });
    }
  }

  const yogaSources = [
    root.dhana_yogas,
    root.health_yogas,
    root.knowledge_yogas,
    root.putra_yogas,
    root.spiritual_yogas,
  ];
  const yogas: DomainYogaItem[] = [];
  for (const src of yogaSources) {
    if (!Array.isArray(src)) continue;
    for (const y of src) {
      if (typeof y === "string" && y.trim()) {
        yogas.push({ name: y.trim(), type: null, description: null });
        continue;
      }
      const yRec = asRecord(y);
      if (!yRec) continue;
      const name = readString(yRec.name);
      if (!name) continue;
      yogas.push({
        name,
        type: readString(yRec.type),
        description: readString(yRec.effect ?? yRec.desc ?? yRec.description),
      });
    }
  }

  const dChartsUsed: Array<{ chart: string; used: boolean }> = [];
  const dChartsRec = asRecord(root.d_charts_used);
  if (dChartsRec) {
    for (const [chart, used] of Object.entries(dChartsRec)) {
      if (typeof used === "boolean") {
        dChartsUsed.push({ chart, used });
      }
    }
  }

  let healthExtras: HealthExtras | null = null;
  if (reportType === "health" || root.ayurvedic_dosha || root.vulnerable_areas) {
    const doshaRec = asRecord(root.ayurvedic_dosha);
    const doshaScoresRec = asRecord(doshaRec?.dosha_scores);
    const doshaPctsRec = asRecord(doshaRec?.dosha_percentages);
    const doshaScores: Array<{ name: string; score: number; pct: number | null }> = [];
    if (doshaScoresRec) {
      for (const [k, v] of Object.entries(doshaScoresRec)) {
        const val = readNumber(v);
        if (val !== null) {
          doshaScores.push({
            name: k,
            score: val,
            pct: readNumber(doshaPctsRec?.[k]),
          });
        }
      }
    }

    const vulnerableAreas: HealthExtras["vulnerableAreas"] = [];
    if (Array.isArray(root.vulnerable_areas)) {
      for (const item of root.vulnerable_areas) {
        const vRec = asRecord(item);
        if (!vRec) continue;
        const bodyArea = readString(vRec.body_area);
        if (!bodyArea) continue;
        vulnerableAreas.push({
          source: readString(vRec.source),
          sign: readString(vRec.sign),
          bodyArea,
          reason: readString(vRec.reason),
        });
      }
    }

    const marakaRec = asRecord(root.maraka_analysis);
    const longevityRec = asRecord(root.longevity);

    healthExtras = {
      ayurvedicDosha: doshaRec
        ? {
            primaryDosha: readString(doshaRec.primary_dosha),
            description: readString(doshaRec.description),
            scores: doshaScores,
          }
        : null,
      vulnerableAreas,
      marakaAnalysis: marakaRec
        ? {
            riskLevel: readString(marakaRec.risk_level),
            riskScore: readNumber(marakaRec.risk_score),
            notes: readStringArray(marakaRec.analysis),
          }
        : null,
      longevity: longevityRec
        ? {
            classification: readString(longevityRec.classification),
            classicalBasis: readString(longevityRec.classical_basis),
          }
        : null,
    };
  }

  let childrenExtras: ChildrenExtras | null = null;
  const fertRec = asRecord(root.fertility_sphuta);
  if (fertRec) {
    const beeja = asRecord(fertRec.beeja_sphuta);
    const kshetra = asRecord(fertRec.kshetra_sphuta);
    childrenExtras = {
      beejaSphuta: beeja
        ? {
            sign: readString(beeja.sign),
            longitude: readNumber(beeja.longitude),
            interpretation: readString(beeja.interpretation),
          }
        : null,
      kshetraSphuta: kshetra
        ? {
            sign: readString(kshetra.sign),
            longitude: readNumber(kshetra.longitude),
            interpretation: readString(kshetra.interpretation),
          }
        : null,
    };
  }

  let loyaltyExtras: LoyaltyExtras | null = null;
  if (reportType === "loyalty" || summaryRec?.dimensions) {
    const dimsRec = asRecord(summaryRec?.dimensions);
    const dimensions: LoyaltyExtras["dimensions"] = [];
    if (dimsRec) {
      for (const [k, v] of Object.entries(dimsRec)) {
        const dRec = asRecord(v);
        if (!dRec) continue;
        dimensions.push({
          key: k,
          title: humanizeKey(k),
          score: readNumber(dRec.score),
          max: readNumber(dRec.max),
          pct: readNumber(dRec.pct),
          label: readString(dRec.label),
        });
      }
    }
    const afterMar = asRecord(summaryRec?.loyalty_after_marriage);
    loyaltyExtras = {
      behavioralLoyaltyPct: readNumber(summaryRec?.behavioral_loyalty_pct),
      loyaltyAfterMarriageScore: readNumber(afterMar?.score),
      loyaltyAfterMarriageLabel: readString(afterMar?.label),
      contextNote: readString(summaryRec?.context_note),
      ethicalNote: readString(summaryRec?.jup_sat_note),
      dimensions,
    };
  }

  let lifeOverviewExtras: LifeOverviewExtras | null = null;
  const dsRec = asRecord(root.domain_scores);
  if (reportType === "life-overview" || dsRec || Array.isArray(root.themes)) {
    const domainScores: LifeOverviewExtras["domainScores"] = [];
    if (dsRec) {
      for (const [domain, v] of Object.entries(dsRec)) {
        const dRec = asRecord(v);
        if (!dRec) continue;
        domainScores.push({
          domain: humanizeKey(domain),
          score: readNumber(dRec.score),
          maxScore: readNumber(dRec.max_score),
          percentage: readNumber(dRec.percentage),
          label: readString(dRec.label),
        });
      }
    }
    const themes: LifeOverviewExtras["themes"] = [];
    if (Array.isArray(root.themes)) {
      for (const t of root.themes) {
        const tRec = asRecord(t);
        if (!tRec) continue;
        const themeName = readString(tRec.theme);
        const description = readString(tRec.description);
        if (!themeName || !description) continue;
        themes.push({
          theme: themeName,
          description,
          domains: readStringArray(tRec.domains),
        });
      }
    }
    lifeOverviewExtras = {
      domainScores,
      themes,
      subReportsAvailable: readStringArray(root.sub_reports_available),
    };
  }

  return {
    reportType,
    score,
    maxScore,
    label,
    narrative,
    strengths,
    challenges,
    modules,
    yogas,
    dChartsUsed,
    healthExtras,
    childrenExtras,
    loyaltyExtras,
    lifeOverviewExtras,
    unknownSections: collectUnknownSections(root, consumed),
  };
}

export function extractMatchingSummary(rawResult: unknown): NormalizedMatchingReport {
  const result = asRecord(rawResult) ?? {};
  const meta = asRecord(result.meta);
  const guna =
    asRecord(result.guna_milan ?? result.ashta_kuta ?? result.ashtakoot) ?? {};

  const matchingId =
    readString(result._id) ??
    readString(result.matching_id) ??
    readString(meta?._id) ??
    readString(meta?.matching_id);

  const totalScore =
    readNumber(result.total_score) ??
    readNumber(result.overall_score) ??
    readNumber(guna.total_points ?? guna.obtained_points ?? guna.total_score) ??
    0;

  const maxScore =
    readNumber(result.max_score) ??
    readNumber(guna.max_points) ??
    (Array.isArray(result.layers) ? 100 : 36);

  const percentage =
    readNumber(result.percentage) ??
    (maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : null);

  const verdict =
    readString(result.verdict) ??
    readString(guna.verdict) ??
    readString(result.compatibility_label) ??
    "Compatibility Evaluated";

  const verdictReason = readString(result.verdict_reason);
  const summary =
    readString(result.summary) ??
    readString(result.summary_text) ??
    readString(result.narrative) ??
    readString(result.conclusion) ??
    "Compatibility analysis synthesized from natal charts.";

  const filtersRec = asRecord(result.filters);
  const filtersPassed = readBoolean(filtersRec?.passed);
  const failedFilters = readStringArray(filtersRec?.failed_filters);
  const filterDetailsRec = asRecord(filtersRec?.details);
  const filterDetails: MatchingFilterItem[] = [];
  if (filterDetailsRec) {
    for (const [k, v] of Object.entries(filterDetailsRec)) {
      const fRec = asRecord(v);
      if (!fRec) continue;
      filterDetails.push({
        key: k,
        title: readString(fRec.filter) ?? humanizeKey(k),
        passed: readBoolean(fRec.passed),
        reason: readString(fRec.reason),
      });
    }
  }

  const layers: MatchingLayerItem[] = [];
  if (Array.isArray(result.layers)) {
    for (const item of result.layers) {
      const lRec = asRecord(item);
      if (!lRec) continue;
      const layerName = readString(lRec.layer);
      if (!layerName) continue;
      layers.push({
        layerKey: readString(lRec.layer_key) ?? layerName.toLowerCase(),
        layerName,
        score: readNumber(lRec.score),
        maxScore: readNumber(lRec.max_score),
        weight: readNumber(lRec.weight),
        percentage: readNumber(lRec.percentage),
        summary: readString(lRec.summary),
        factors: readStringArray(lRec.factors),
      });
    }
  }

  const kutaTable = asRecord(guna.kutas ?? guna.breakdown ?? result.kutas);
  const legacyKutas = kutaTable
    ? Object.entries(kutaTable).map(([k, v]) => {
        const rec = asRecord(v);
        return {
          name: k.replace(/_/g, " "),
          score: readNumber(rec?.obtained ?? rec?.score ?? v) ?? 0,
          max: readNumber(rec?.max ?? rec?.total) ?? 8,
          note: readString(rec?.status ?? rec?.remark) ?? "",
        };
      })
    : [];

  const manglikFilter = asRecord(filterDetailsRec?.manglik);
  const personAManglik = Boolean(
    asRecord(result.person_a_manglik ?? result.manglik_a)?.is_manglik ??
      manglikFilter?.manglik_a,
  );
  const personBManglik = Boolean(
    asRecord(result.person_b_manglik ?? result.manglik_b)?.is_manglik ??
      manglikFilter?.manglik_b,
  );

  return {
    matchingId,
    totalScore,
    maxScore,
    percentage,
    verdict,
    verdictReason,
    summary,
    filtersPassed,
    failedFilters,
    filterDetails,
    layers,
    legacyKutas,
    personAManglik,
    personBManglik,
  };
}
