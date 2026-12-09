import { getPlanetGlyph } from "./dasha-adapter";

export interface KarakaItem {
  role: string;
  planet: string;
  glyph: string;
  degInSign: number | null;
  longitude: number | null;
  rank: number | null;
}

export interface SpecialLagnaItem {
  code: string;
  name: string;
  sign: string | null;
  degreeInSign: number | null;
  longitude: number | null;
  description: string | null;
}

export interface SpecialLagnasSection {
  available: boolean;
  items: SpecialLagnaItem[];
  summary: string[];
}

export interface UpagrahaItem {
  key: string;
  name: string;
  sign: string | null;
  degreeInSign: number | null;
  longitude: number | null;
  house: number | null;
  description: string | null;
}

export interface UpagrahasSection {
  available: boolean;
  items: UpagrahaItem[];
  summary: string[];
}

export interface AvasthaSubState {
  state: string | null;
  description: string | null;
  effectivenessPct: number | null;
  score: number | null;
}

export interface PlanetAvasthaItem {
  planet: string;
  glyph: string;
  overallState: string | null;
  compositeEffectiveness: number | null;
  balaadi: AvasthaSubState | null;
  jagradaadi: AvasthaSubState | null;
  deeptaadi: AvasthaSubState | null;
  lajjitaadi: AvasthaSubState | null;
}

export interface AvasthasSection {
  available: boolean;
  items: PlanetAvasthaItem[];
  summary: string[];
}

export interface BhriguBinduSection {
  available: boolean;
  longitude: number | null;
  sign: string | null;
  degreeInSign: number | null;
  house: number | null;
  signLord: string | null;
  nakshatra: string | null;
  nakshatraLord: string | null;
  houseTheme: string | null;
  activatingPlanets: string[];
  interpretation: string | null;
  transitSensitivity: string | null;
  summary: string[];
}

export interface ArgalaInterventionItem {
  fromHouse: number | null;
  offset: number | null;
  type: string | null;
  givingPlanets: string[];
  givingStrength: number | null;
  obstructHouse: number | null;
  obstructPlanets: string[];
  obstructStrength: number | null;
}

export interface ArgalaHouseItem {
  houseKey: string;
  houseNumber: number;
  label: string | null;
  totalSupport: number | null;
  totalObstruction: number | null;
  netScore: number | null;
  interventions: ArgalaInterventionItem[];
}

export interface ArgalaSection {
  available: boolean;
  houses: ArgalaHouseItem[];
  strongHouses: number[];
  challengedHouses: number[];
  interpretation: string | null;
  details: string[];
}

export interface KpPlanetItem {
  planet: string;
  glyph: string;
  kpNumber: number | null;
  sign: string | null;
  degreeInSign: number | null;
  nakshatra: string | null;
  starLord: string | null;
  subLord: string | null;
  subSubLord: string | null;
}

export interface KpCuspItem {
  houseKey: string;
  houseNumber: number;
  kpNumber: number | null;
  sign: string | null;
  degreeInSign: number | null;
  nakshatra: string | null;
  starLord: string | null;
  subLord: string | null;
  subSubLord: string | null;
}

export interface KpSignificatorItem {
  planet: string;
  glyph: string;
  significatorHouses: number[];
  starOccupants: string[];
  occupiedHouse: number | null;
  ownedHouses: number[];
}

export interface KpRulingPlanets {
  dayLord: string | null;
  moonStarLord: string | null;
  moonSubLord: string | null;
  ascStarLord: string | null;
  ascSubLord: string | null;
  strongest: string | null;
  frequency: Record<string, number>;
}

export interface KpSection {
  available: boolean;
  sourceKey: "kp_data" | "kp_system" | null;
  planets: KpPlanetItem[];
  cusps: KpCuspItem[];
  significators: KpSignificatorItem[];
  rulingPlanets: KpRulingPlanets | null;
  summary: string[];
  availableSubsections: string[];
}

export interface NormalizedExtendedVedic {
  karakas: KarakaItem[];
  specialLagnas: SpecialLagnasSection;
  upagrahas: UpagrahasSection;
  avasthas: AvasthasSection;
  bhriguBindu: BhriguBinduSection;
  argala: ArgalaSection;
  kp: KpSection;
}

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

function readStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => {
      if (typeof item === "string") return item.trim();
      const rec = asRecord(item);
      if (rec) {
        return (
          readString(rec.planet) ??
          readString(rec.name) ??
          readString(rec.description) ??
          ""
        );
      }
      return "";
    })
    .filter((item) => item.length > 0);
}

function readNumberArray(val: unknown): number[] {
  if (!Array.isArray(val)) return [];
  return val.filter((n): n is number => typeof n === "number" && Number.isFinite(n));
}

export function adaptKarakas(rawKundali: unknown): KarakaItem[] {
  const root = asRecord(rawKundali);
  const karakasRec = asRecord(root?.karakas);
  if (!karakasRec) return [];

  const items: KarakaItem[] = [];
  for (const [role, val] of Object.entries(karakasRec)) {
    if (role === "summary") continue;
    if (typeof val === "string" && val.trim()) {
      items.push({
        role,
        planet: val.trim(),
        glyph: getPlanetGlyph(val),
        degInSign: null,
        longitude: null,
        rank: null,
      });
      continue;
    }
    const rec = asRecord(val);
    if (!rec) continue;
    const planet = readString(rec.planet);
    if (!planet) continue;
    items.push({
      role,
      planet,
      glyph: getPlanetGlyph(planet),
      degInSign: readNumber(rec.deg_in_sign ?? rec.degree_in_sign),
      longitude: readNumber(rec.longitude),
      rank: readNumber(rec.rank),
    });
  }

  return items.sort((a, b) => {
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
    if (a.rank !== null) return -1;
    if (b.rank !== null) return 1;
    return 0;
  });
}

export function adaptSpecialLagnas(rawKundali: unknown): SpecialLagnasSection {
  const root = asRecord(rawKundali);
  const rec = asRecord(root?.special_lagnas);
  if (!rec) {
    return { available: false, items: [], summary: [] };
  }

  const items: SpecialLagnaItem[] = [];
  for (const [code, val] of Object.entries(rec)) {
    if (code === "summary") continue;
    const itemRec = asRecord(val);
    if (!itemRec) continue;
    const name = readString(itemRec.name) ?? code;
    const sign = readString(itemRec.sign ?? itemRec.rashi);
    items.push({
      code,
      name,
      sign,
      degreeInSign: readNumber(itemRec.degree_in_sign),
      longitude: readNumber(itemRec.longitude),
      description: readString(itemRec.description),
    });
  }

  const summary = readStringArray(rec.summary);
  return {
    available: items.length > 0 || summary.length > 0,
    items,
    summary,
  };
}

export function adaptUpagrahas(rawKundali: unknown): UpagrahasSection {
  const root = asRecord(rawKundali);
  const rec = asRecord(root?.upagrahas);
  if (!rec) {
    return { available: false, items: [], summary: [] };
  }

  const items: UpagrahaItem[] = [];
  for (const [key, val] of Object.entries(rec)) {
    if (key === "summary") continue;
    const itemRec = asRecord(val);
    if (!itemRec) continue;
    items.push({
      key,
      name: readString(itemRec.name) ?? key,
      sign: readString(itemRec.sign ?? itemRec.rashi),
      degreeInSign: readNumber(itemRec.degree_in_sign),
      longitude: readNumber(itemRec.longitude),
      house: readNumber(itemRec.house),
      description: readString(itemRec.description),
    });
  }

  const summary = readStringArray(rec.summary);
  return {
    available: items.length > 0 || summary.length > 0,
    items,
    summary,
  };
}

function parseAvasthaSubState(val: unknown): AvasthaSubState | null {
  const rec = asRecord(val);
  if (!rec) return null;
  const state = readString(rec.state);
  const description = readString(rec.description);
  const effectivenessPct = readNumber(rec.effectiveness_pct);
  const score = readNumber(rec.score);
  if (!state && !description && effectivenessPct === null && score === null) {
    return null;
  }
  return { state, description, effectivenessPct, score };
}

export function adaptAvasthas(rawKundali: unknown): AvasthasSection {
  const root = asRecord(rawKundali);
  const rec = asRecord(root?.avasthas);
  if (!rec) {
    return { available: false, items: [], summary: [] };
  }

  const items: PlanetAvasthaItem[] = [];
  for (const [planet, val] of Object.entries(rec)) {
    if (planet === "summary") continue;
    const itemRec = asRecord(val);
    if (!itemRec) continue;
    items.push({
      planet,
      glyph: getPlanetGlyph(planet),
      overallState: readString(itemRec.overall_state),
      compositeEffectiveness: readNumber(itemRec.composite_effectiveness),
      balaadi: parseAvasthaSubState(itemRec.balaadi),
      jagradaadi: parseAvasthaSubState(itemRec.jagradaadi),
      deeptaadi: parseAvasthaSubState(itemRec.deeptaadi),
      lajjitaadi: parseAvasthaSubState(itemRec.lajjitaadi),
    });
  }

  const summary = readStringArray(rec.summary);
  return {
    available: items.length > 0 || summary.length > 0,
    items,
    summary,
  };
}

export function adaptBhriguBindu(rawKundali: unknown): BhriguBinduSection {
  const root = asRecord(rawKundali);
  const rec = asRecord(root?.bhrigu_bindu);
  if (!rec) {
    return {
      available: false,
      longitude: null,
      sign: null,
      degreeInSign: null,
      house: null,
      signLord: null,
      nakshatra: null,
      nakshatraLord: null,
      houseTheme: null,
      activatingPlanets: [],
      interpretation: null,
      transitSensitivity: null,
      summary: [],
    };
  }

  const sign = readString(rec.sign ?? rec.rashi);
  const longitude = readNumber(rec.longitude);
  const degreeInSign = readNumber(rec.degree_in_sign);
  const house = readNumber(rec.house);
  const rawNak = readString(rec.nakshatra);
  const rawNakLord = readString(rec.nakshatra_lord);
  const nakshatra = rawNak && rawNak.toLowerCase() !== "unknown" ? rawNak : null;
  const nakshatraLord =
    rawNakLord && rawNakLord.toLowerCase() !== "unknown" ? rawNakLord : null;

  return {
    available:
      sign !== null ||
      longitude !== null ||
      readString(rec.interpretation) !== null,
    longitude,
    sign,
    degreeInSign,
    house,
    signLord: readString(rec.sign_lord),
    nakshatra,
    nakshatraLord,
    houseTheme: readString(rec.house_theme),
    activatingPlanets: readStringArray(rec.activating_planets),
    interpretation: readString(rec.interpretation),
    transitSensitivity: readString(rec.transit_sensitivity),
    summary: readStringArray(rec.summary),
  };
}

export function adaptArgala(rawKundali: unknown): ArgalaSection {
  const root = asRecord(rawKundali);
  const rec = asRecord(root?.argala);
  if (!rec) {
    return {
      available: false,
      houses: [],
      strongHouses: [],
      challengedHouses: [],
      interpretation: null,
      details: [],
    };
  }

  const houses: ArgalaHouseItem[] = [];
  for (let i = 1; i <= 12; i += 1) {
    const key = `H${i}`;
    const hRec = asRecord(rec[key]);
    if (!hRec) continue;

    const rawArgalas = Array.isArray(hRec.argalas) ? hRec.argalas : [];
    const interventions: ArgalaInterventionItem[] = [];
    for (const item of rawArgalas) {
      const aRec = asRecord(item);
      if (!aRec) continue;
      interventions.push({
        fromHouse: readNumber(aRec.from_house),
        offset: readNumber(aRec.offset),
        type: readString(aRec.type),
        givingPlanets: readStringArray(aRec.giving_planets),
        givingStrength: readNumber(aRec.giving_strength),
        obstructHouse: readNumber(aRec.obstruct_house),
        obstructPlanets: readStringArray(aRec.obstruct_planets),
        obstructStrength: readNumber(aRec.obstruct_strength),
      });
    }

    houses.push({
      houseKey: key,
      houseNumber: readNumber(hRec.house) ?? i,
      label: readString(hRec.label),
      totalSupport: readNumber(hRec.total_support),
      totalObstruction: readNumber(hRec.total_obstruction),
      netScore: readNumber(hRec.net_score),
      interventions,
    });
  }

  const summaryRec = asRecord(rec.summary);
  return {
    available: houses.length > 0,
    houses,
    strongHouses: readNumberArray(summaryRec?.strong_houses),
    challengedHouses: readNumberArray(summaryRec?.challenged_houses),
    interpretation: readString(summaryRec?.interpretation),
    details: readStringArray(summaryRec?.details),
  };
}

export function adaptKpData(rawKundali: unknown): KpSection {
  const root = asRecord(rawKundali);
  const hasKpData = asRecord(root?.kp_data) !== null;
  const kpRec = asRecord(root?.kp_data) ?? asRecord(root?.kp_system);
  if (!kpRec) {
    return {
      available: false,
      sourceKey: null,
      planets: [],
      cusps: [],
      significators: [],
      rulingPlanets: null,
      summary: [],
      availableSubsections: [],
    };
  }

  const planets: KpPlanetItem[] = [];
  const planetKpRec = asRecord(kpRec.planet_kp);
  if (planetKpRec) {
    for (const [planet, val] of Object.entries(planetKpRec)) {
      const pRec = asRecord(val);
      if (!pRec) continue;
      planets.push({
        planet,
        glyph: getPlanetGlyph(planet),
        kpNumber: readNumber(pRec.kp_number),
        sign: readString(pRec.sign ?? pRec.rashi),
        degreeInSign: readNumber(pRec.degree_in_sign),
        nakshatra: readString(pRec.nakshatra),
        starLord: readString(pRec.star_lord),
        subLord: readString(pRec.sub_lord),
        subSubLord: readString(pRec.sub_sub_lord),
      });
    }
  }

  const cusps: KpCuspItem[] = [];
  const cuspKpRec = asRecord(kpRec.cusp_kp);
  if (cuspKpRec) {
    for (let i = 1; i <= 12; i += 1) {
      const key = `H${i}`;
      const cRec = asRecord(cuspKpRec[key]);
      if (!cRec) continue;
      cusps.push({
        houseKey: key,
        houseNumber: i,
        kpNumber: readNumber(cRec.kp_number),
        sign: readString(cRec.sign ?? cRec.rashi),
        degreeInSign: readNumber(cRec.degree_in_sign),
        nakshatra: readString(cRec.nakshatra),
        starLord: readString(cRec.star_lord),
        subLord: readString(cRec.sub_lord),
        subSubLord: readString(cRec.sub_sub_lord),
      });
    }
  }

  const significators: KpSignificatorItem[] = [];
  const sigRec = asRecord(kpRec.significators);
  if (sigRec) {
    for (const [planet, val] of Object.entries(sigRec)) {
      const sRec = asRecord(val);
      if (!sRec) continue;
      significators.push({
        planet,
        glyph: getPlanetGlyph(planet),
        significatorHouses: readNumberArray(sRec.significator_houses),
        starOccupants: readStringArray(sRec.star_occupants),
        occupiedHouse: readNumber(sRec.occupied_house),
        ownedHouses: readNumberArray(sRec.owned_houses),
      });
    }
  }

  const rulingRec = asRecord(kpRec.ruling_planets);
  let rulingPlanets: KpRulingPlanets | null = null;
  if (rulingRec) {
    const freqRec = asRecord(rulingRec.frequency);
    const frequency: Record<string, number> = {};
    if (freqRec) {
      for (const [p, count] of Object.entries(freqRec)) {
        const num = readNumber(count);
        if (num !== null) frequency[p] = num;
      }
    }
    rulingPlanets = {
      dayLord: readString(rulingRec.day_lord),
      moonStarLord: readString(rulingRec.moon_star_lord),
      moonSubLord: readString(rulingRec.moon_sub_lord),
      ascStarLord: readString(rulingRec.asc_star_lord),
      ascSubLord: readString(rulingRec.asc_sub_lord),
      strongest: readString(rulingRec.strongest),
      frequency,
    };
  }

  const availableSubsections: string[] = [];
  if (planets.length > 0) availableSubsections.push("Planetary Sub-Lords");
  if (cusps.length > 0) availableSubsections.push("Cuspal Sub-Lords");
  if (significators.length > 0) availableSubsections.push("Significators");
  if (rulingPlanets) availableSubsections.push("Ruling Planets");

  return {
    available: availableSubsections.length > 0,
    sourceKey: hasKpData ? "kp_data" : "kp_system",
    planets,
    cusps,
    significators,
    rulingPlanets,
    summary: readStringArray(kpRec.summary),
    availableSubsections,
  };
}

export function adaptExtendedVedic(rawKundali: unknown): NormalizedExtendedVedic {
  return {
    karakas: adaptKarakas(rawKundali),
    specialLagnas: adaptSpecialLagnas(rawKundali),
    upagrahas: adaptUpagrahas(rawKundali),
    avasthas: adaptAvasthas(rawKundali),
    bhriguBindu: adaptBhriguBindu(rawKundali),
    argala: adaptArgala(rawKundali),
    kp: adaptKpData(rawKundali),
  };
}
