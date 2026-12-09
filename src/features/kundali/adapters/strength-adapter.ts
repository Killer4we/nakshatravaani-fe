import { getPlanetGlyph } from "./dasha-adapter";

export interface ShadbalaComponent {
  key: string;
  label: string;
  value: number;
  description: string;
}

export interface PlanetStrengthItem {
  planet: string;
  glyph: string;
  strength: number | null;
  label: string | null;
  house: number | null;
  sign: string | null;
  shadbalaComponents: ShadbalaComponent[];
}

export interface BavHouseRow {
  houseNumber: number;
  houseKey: string;
  sign: string | null;
  lord: string | null;
  values: Record<string, number | null>;
}

export interface SavHouseRow {
  houseNumber: number;
  houseKey: string;
  sign: string | null;
  lord: string | null;
  sav: number | null;
  savLabel: string | null;
  netAspect: number | null;
  strength: number | null;
  label: string | null;
  planets: string[];
}

export interface NormalizedStrengths {
  hasPlanetStrengths: boolean;
  planetStrengths: PlanetStrengthItem[];
  hasPartialShadbalaOnly: boolean;
  shadbalaComponentKeys: string[];
  hasHouseStrengths: boolean;
  hasBav: boolean;
  bavPlanets: string[];
  bavRows: BavHouseRow[];
  hasSav: boolean;
  savRows: SavHouseRow[];
  savTotal: number | null;
  savMax: number | null;
  houseRows: SavHouseRow[];
}

const SHADBALA_DESCRIPTIONS: Record<string, { label: string; description: string }> = {
  naisargika: {
    label: "Naisargika Bala",
    description: "Inherent natural luminosity and innate strength of the Graha.",
  },
  kala: {
    label: "Kala Bala",
    description: "Temporal strength derived from day/night and time-of-birth factors.",
  },
  drik: {
    label: "Drik Bala",
    description: "Aspectual strength modulated by benefic and malefic Drishti.",
  },
  sthana: {
    label: "Sthana Bala",
    description: "Positional strength by sign dignity and house placement.",
  },
  dig: {
    label: "Dig Bala",
    description: "Directional strength based on angular house alignment.",
  },
  chesta: {
    label: "Chesta Bala",
    description: "Motional strength reflecting planetary speed and retrogression.",
  },
};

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

function readFiniteNumber(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) ? val : null;
}

function readStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item.length > 0);
}

function parseHouseNumber(key: string): number | null {
  const match = /^H(\d+)$/i.exec(key.trim());
  if (!match) return null;
  const num = Number(match[1]);
  return num >= 1 && num <= 12 ? num : null;
}

export function adaptStrengthData(rawKundali: unknown): NormalizedStrengths {
  const root = asRecord(rawKundali);
  const rawStrengths = asRecord(root?.strengths);
  const rawHouses = asRecord(root?.houses);
  const rawHouseStrengths = asRecord(root?.house_strengths);

  const planetStrengths: PlanetStrengthItem[] = [];
  const componentKeySet = new Set<string>();

  if (rawStrengths) {
    for (const [planet, value] of Object.entries(rawStrengths)) {
      const rec = asRecord(value);
      if (!rec) continue;
      const strength = readFiniteNumber(rec.strength);
      const label = readString(rec.label);
      const house = readFiniteNumber(rec.house);
      const sign = readString(rec.sign);
      const shadbalaRec = asRecord(rec.shadbala);
      const shadbalaComponents: ShadbalaComponent[] = [];

      if (shadbalaRec) {
        for (const [compKey, compVal] of Object.entries(shadbalaRec)) {
          const num = readFiniteNumber(compVal);
          if (num === null) continue;
          componentKeySet.add(compKey);
          const meta = SHADBALA_DESCRIPTIONS[compKey];
          shadbalaComponents.push({
            key: compKey,
            label: meta?.label ?? compKey.replace(/_/g, " "),
            value: num,
            description:
              meta?.description ??
              `Backend-supplied Shadbala component (${compKey}).`,
          });
        }
      }

      if (strength !== null || label !== null || shadbalaComponents.length > 0) {
        planetStrengths.push({
          planet,
          glyph: getPlanetGlyph(planet),
          strength,
          label,
          house: house !== null ? Math.trunc(house) : null,
          sign,
          shadbalaComponents,
        });
      }
    }
  }

  const houseRows: SavHouseRow[] = [];
  const bavRows: BavHouseRow[] = [];
  const bavPlanetOrder: string[] = [];
  const bavPlanetSeen = new Set<string>();
  let hasAnyHouseStrength = false;
  let hasAnySav = false;
  let hasAnyBav = false;
  let savSum = 0;
  let maxSav: number | null = null;

  // Preserve canonical H1..H12 ordering if any house key is present
  const houseKeys = Array.from({ length: 12 }, (_, idx) => `H${idx + 1}`);
  const hasAnyHouseKey =
    (rawHouses && Object.keys(rawHouses).some((k) => parseHouseNumber(k) !== null)) ||
    (rawHouseStrengths &&
      Object.keys(rawHouseStrengths).some((k) => parseHouseNumber(k) !== null));

  if (hasAnyHouseKey) {
    for (const key of houseKeys) {
      const houseNum = parseHouseNumber(key) ?? 1;
      const houseRec = asRecord(rawHouses?.[key]);
      const strengthRec = asRecord(rawHouseStrengths?.[key]);

      if (strengthRec) {
        hasAnyHouseStrength = true;
      }

      const sign = readString(houseRec?.sign ?? houseRec?.rashi);
      const lord = readString(houseRec?.lord);
      const planetsFromHouse = readStringArray(houseRec?.planets);
      const planetsFromStrength = readStringArray(strengthRec?.planets);
      const planets =
        planetsFromHouse.length > 0 ? planetsFromHouse : planetsFromStrength;

      const strength = readFiniteNumber(strengthRec?.strength);
      const label = readString(strengthRec?.label);
      const netAspect = readFiniteNumber(strengthRec?.net_aspect);
      const sav = readFiniteNumber(strengthRec?.sav);
      const savLabel = readString(strengthRec?.sav_label);

      if (sav !== null) {
        hasAnySav = true;
        savSum += sav;
        maxSav = maxSav === null ? sav : Math.max(maxSav, sav);
      }

      const bavRec = asRecord(strengthRec?.bav);
      const bavValues: Record<string, number | null> = {};
      if (bavRec) {
        for (const [bavPlanet, bavRaw] of Object.entries(bavRec)) {
          const num = readFiniteNumber(bavRaw);
          bavValues[bavPlanet] = num;
          if (!bavPlanetSeen.has(bavPlanet)) {
            bavPlanetSeen.add(bavPlanet);
            bavPlanetOrder.push(bavPlanet);
          }
          if (num !== null) {
            hasAnyBav = true;
          }
        }
      }

      houseRows.push({
        houseNumber: houseNum,
        houseKey: key,
        sign,
        lord,
        sav,
        savLabel,
        netAspect,
        strength,
        label,
        planets,
      });

      bavRows.push({
        houseNumber: houseNum,
        houseKey: key,
        sign,
        lord,
        values: bavValues,
      });
    }
  }

  const shadbalaComponentKeys = Array.from(componentKeySet);
  const fullSix = ["sthana", "dig", "kala", "chesta", "naisargika", "drik"];
  const hasPartialShadbalaOnly =
    shadbalaComponentKeys.length > 0 &&
    fullSix.some((k) => !shadbalaComponentKeys.includes(k));

  return {
    hasPlanetStrengths: planetStrengths.length > 0,
    planetStrengths,
    hasPartialShadbalaOnly,
    shadbalaComponentKeys,
    hasHouseStrengths: hasAnyHouseStrength || houseRows.some((h) => h.sign !== null),
    hasBav: hasAnyBav && bavPlanetOrder.length > 0,
    bavPlanets: bavPlanetOrder,
    bavRows,
    hasSav: hasAnySav,
    savRows: houseRows,
    savTotal: hasAnySav ? savSum : null,
    savMax: maxSav,
    houseRows,
  };
}
