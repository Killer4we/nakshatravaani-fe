export type DashaPeriodStatus = "completed" | "current" | "future" | "unknown";

export interface PratyantardashaNode {
  planet: string;
  glyph: string;
  start: string | null;
  end: string | null;
  years: number | null;
  status: DashaPeriodStatus;
}

export interface AntardashaNode {
  planet: string;
  glyph: string;
  start: string | null;
  end: string | null;
  years: number | null;
  status: DashaPeriodStatus;
  pratyantardashas: PratyantardashaNode[];
}

export interface MahadashaNode {
  planet: string;
  glyph: string;
  start: string | null;
  end: string | null;
  years: number | null;
  status: DashaPeriodStatus;
  antardashas: AntardashaNode[];
}

export interface BackendCurrentDashaHint {
  maha: string | null;
  antar: string | null;
  pratyar: string | null;
}

export interface NormalizedVimshottari {
  available: boolean;
  mahadashas: MahadashaNode[];
  currentMahadasha: string | null;
  currentAntardasha: string | null;
  currentPratyantardasha: string | null;
  backendCurrentHint: BackendCurrentDashaHint | null;
  timezonePolicy: string;
  referenceDateIso: string;
  hasIncompleteHierarchy: boolean;
}

export interface DashaAdapterOptions {
  /**
   * Explicit ISO calendar date (`YYYY-MM-DD`) used only when backend period nodes
   * omit explicit current-period booleans. Defaults to UTC calendar date.
   */
  referenceDateIso?: string;
}

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mars: "♂",
  Mercury: "☿",
  Jupiter: "♃",
  Venus: "♀",
  Saturn: "♄",
  Rahu: "☊",
  Ketu: "☋",
};

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export const DASHA_TIMEZONE_POLICY =
  "Period status derived by comparing backend ISO calendar dates against UTC reference date (YYYY-MM-DD); natal Dasha dates are never recalculated in frontend.";

export function getPlanetGlyph(planet: string): string {
  const clean = planet.trim();
  return PLANET_GLYPHS[clean] ?? "✦";
}

export function getUtcTodayIso(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const day = String(now.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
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

function readBoolean(val: unknown): boolean | null {
  return typeof val === "boolean" ? val : null;
}

export function isValidIsoDate(value: string | null): value is string {
  if (!value) return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

function classifyPeriodStatus(
  node: Record<string, unknown>,
  start: string | null,
  end: string | null,
  referenceDateIso: string,
): DashaPeriodStatus {
  const explicitCurrent =
    readBoolean(node.is_current) ?? readBoolean(node.current);
  if (explicitCurrent === true) return "current";

  if (!isValidIsoDate(start) || !isValidIsoDate(end)) {
    return "unknown";
  }
  if (start > end) {
    return "unknown";
  }
  if (referenceDateIso < start) return "future";
  if (referenceDateIso > end) return "completed";
  return "current";
}

function sortChronologically<
  T extends { start: string | null; end: string | null },
>(items: T[]): T[] {
  if (items.length <= 1) return items;
  let alreadySorted = true;
  for (let i = 1; i < items.length; i += 1) {
    const prev = items[i - 1].start;
    const curr = items[i].start;
    if (isValidIsoDate(prev) && isValidIsoDate(curr) && curr < prev) {
      alreadySorted = false;
      break;
    }
  }
  if (alreadySorted) return items;

  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      const aStart = isValidIsoDate(a.item.start) ? a.item.start : null;
      const bStart = isValidIsoDate(b.item.start) ? b.item.start : null;
      if (aStart && bStart && aStart !== bStart) {
        return aStart < bStart ? -1 : 1;
      }
      if (aStart && !bStart) return -1;
      if (!aStart && bStart) return 1;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

function parsePratyantardasha(
  rawList: unknown,
  referenceDateIso: string,
): PratyantardashaNode[] {
  if (!Array.isArray(rawList)) return [];
  const parsed: PratyantardashaNode[] = [];
  for (const item of rawList) {
    const rec = asRecord(item);
    if (!rec) continue;
    const planet = readString(rec.planet) ?? readString(rec.lord);
    if (!planet) continue;
    const start = readString(rec.start);
    const end = readString(rec.end);
    const years = readNumber(rec.years);
    parsed.push({
      planet,
      glyph: getPlanetGlyph(planet),
      start,
      end,
      years,
      status: classifyPeriodStatus(rec, start, end, referenceDateIso),
    });
  }
  return sortChronologically(parsed);
}

function parseAntardasha(
  rawList: unknown,
  referenceDateIso: string,
): { nodes: AntardashaNode[]; incomplete: boolean } {
  if (!Array.isArray(rawList)) {
    return { nodes: [], incomplete: true };
  }
  const parsed: AntardashaNode[] = [];
  let incomplete = rawList.length === 0;
  for (const item of rawList) {
    const rec = asRecord(item);
    if (!rec) continue;
    const planet = readString(rec.planet) ?? readString(rec.lord);
    if (!planet) continue;
    const start = readString(rec.start);
    const end = readString(rec.end);
    const years = readNumber(rec.years);
    const pratyantardashas = parsePratyantardasha(
      rec.pratyantardasha ?? rec.pratyantardashas,
      referenceDateIso,
    );
    if (pratyantardashas.length === 0) {
      incomplete = true;
    }
    parsed.push({
      planet,
      glyph: getPlanetGlyph(planet),
      start,
      end,
      years,
      status: classifyPeriodStatus(rec, start, end, referenceDateIso),
      pratyantardashas,
    });
  }
  return { nodes: sortChronologically(parsed), incomplete };
}

function extractBackendHint(root: Record<string, unknown>): BackendCurrentDashaHint | null {
  const remedies = asRecord(root.remedies);
  const currentDasha = asRecord(remedies?.current_dasha);
  if (!currentDasha) return null;
  const maha = readString(currentDasha.maha);
  const antar = readString(currentDasha.antar);
  const pratyar = readString(currentDasha.pratyar ?? currentDasha.pratyantar);
  if (!maha && !antar && !pratyar) return null;
  return { maha, antar, pratyar };
}

export function adaptVimshottariDasha(
  rawKundali: unknown,
  options?: DashaAdapterOptions,
): NormalizedVimshottari {
  const referenceDateIso = isValidIsoDate(options?.referenceDateIso ?? null)
    ? (options?.referenceDateIso as string)
    : getUtcTodayIso();

  const root = asRecord(rawKundali);
  const vim = asRecord(root?.vimshottari);
  const rawMahas = vim?.mahadasha ?? vim?.mahadashas;
  const backendCurrentHint = root ? extractBackendHint(root) : null;

  if (!Array.isArray(rawMahas) || rawMahas.length === 0) {
    return {
      available: false,
      mahadashas: [],
      currentMahadasha: backendCurrentHint?.maha ?? null,
      currentAntardasha: backendCurrentHint?.antar ?? null,
      currentPratyantardasha: backendCurrentHint?.pratyar ?? null,
      backendCurrentHint,
      timezonePolicy: DASHA_TIMEZONE_POLICY,
      referenceDateIso,
      hasIncompleteHierarchy: false,
    };
  }

  let hasIncompleteHierarchy = false;
  const mahas: MahadashaNode[] = [];

  for (const item of rawMahas) {
    const rec = asRecord(item);
    if (!rec) continue;
    const planet = readString(rec.planet) ?? readString(rec.lord);
    if (!planet) continue;
    const start = readString(rec.start);
    const end = readString(rec.end);
    const years = readNumber(rec.years);
    const adResult = parseAntardasha(
      rec.antardasha ?? rec.antardashas,
      referenceDateIso,
    );
    if (adResult.incomplete) {
      hasIncompleteHierarchy = true;
    }
    mahas.push({
      planet,
      glyph: getPlanetGlyph(planet),
      start,
      end,
      years,
      status: classifyPeriodStatus(rec, start, end, referenceDateIso),
      antardashas: adResult.nodes,
    });
  }

  const ordered = sortChronologically(mahas);
  const activeMaha = ordered.find((m) => m.status === "current") ?? null;
  const activeAntar =
    activeMaha?.antardashas.find((a) => a.status === "current") ?? null;
  const activePratyar =
    activeAntar?.pratyantardashas.find((p) => p.status === "current") ?? null;

  return {
    available: ordered.length > 0,
    mahadashas: ordered,
    currentMahadasha: activeMaha?.planet ?? backendCurrentHint?.maha ?? null,
    currentAntardasha: activeAntar?.planet ?? backendCurrentHint?.antar ?? null,
    currentPratyantardasha:
      activePratyar?.planet ?? backendCurrentHint?.pratyar ?? null,
    backendCurrentHint,
    timezonePolicy: DASHA_TIMEZONE_POLICY,
    referenceDateIso,
    hasIncompleteHierarchy,
  };
}
