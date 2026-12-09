"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { ChartImageStyle, KundaliResponse } from "@/lib/api/types";

export interface SavedKundaliRecord {
  id: string;
  name: string;
  dob: string;
  time: string;
  place: string;
  timezone?: string | null;
  gender: "M" | "F";
  lagna?: string;
  moonSign?: string;
  sunSign?: string;
  nakshatra?: string;
  activeDasha?: string;
  createdAt: string;
  data: KundaliResponse;
}

interface StoredKundaliPayload {
  activeId: string | null;
  records: SavedKundaliRecord[];
}

interface StoredPrefs {
  chartStyle: ChartImageStyle;
}

interface KundaliContextValue {
  kundalis: SavedKundaliRecord[];
  activeKundali: SavedKundaliRecord | null;
  activeKundaliId: string | null;
  hydrated: boolean;
  chartStyle: ChartImageStyle;
  selectKundali: (id: string) => void;
  addKundali: (
    response: KundaliResponse,
    inputMeta?: {
      name?: string;
      dob?: string;
      time?: string;
      place?: string;
      timezone?: string | null;
      gender?: "M" | "F";
    },
  ) => SavedKundaliRecord | null;
  removeKundali: (id: string) => void;
  setChartStyle: (style: ChartImageStyle) => void;
  clearLocalCache: () => void;
}

const KundaliContext = createContext<KundaliContextValue | null>(null);

function storageKeyForUser(uid: string): string {
  return `nv_kundalis_${uid}`;
}

function prefsKeyForUser(uid: string): string {
  return `nv_prefs_${uid}`;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function extractSign(obj: Record<string, unknown> | null): string | undefined {
  if (!obj) return undefined;
  const candidate = obj.rashi ?? obj.sign ?? obj.zodiac;
  return typeof candidate === "string" && candidate.trim() ? candidate.trim() : undefined;
}

function extractActiveDasha(data: KundaliResponse): string | undefined {
  const rec = asRecord(data);
  if (!rec) return undefined;
  const vim = asRecord(rec.vimshottari) ?? asRecord(rec.dasha) ?? asRecord(rec.dashas);
  if (vim) {
    const md = asRecord(vim.current_mahadasha);
    const ad = asRecord(vim.current_antardasha);
    const mdPlanet = (md?.planet ?? md?.lord ?? vim.current_mahadasha) as unknown;
    const adPlanet = (ad?.planet ?? ad?.lord) as unknown;
    if (typeof mdPlanet === "string" && mdPlanet.trim()) {
      return typeof adPlanet === "string" && adPlanet.trim()
        ? `${mdPlanet.trim()} – ${adPlanet.trim()}`
        : mdPlanet.trim();
    }
  }
  const remedies = asRecord(rec.remedies);
  const cur = asRecord(remedies?.current_dasha);
  if (cur) {
    const maha = typeof cur.maha === "string" ? cur.maha.trim() : "";
    const antar = typeof cur.antar === "string" ? cur.antar.trim() : "";
    if (maha) {
      return antar ? `${maha} – ${antar}` : maha;
    }
  }
  return undefined;
}

export function extractKundaliSummary(
  data: KundaliResponse,
  inputMeta?: {
    name?: string;
    dob?: string;
    time?: string;
    place?: string;
    timezone?: string | null;
    gender?: "M" | "F";
  },
): SavedKundaliRecord | null {
  const meta = data.meta ?? {};
  const rawId =
    (typeof meta._id === "string" && meta._id.trim()) ||
    (typeof meta.kundali_id === "string" && meta.kundali_id.trim()) ||
    "";
  if (!rawId) return null;

  const planets = asRecord(data.planets);
  const lagnaObj = asRecord((data as Record<string, unknown>).lagna);
  const houses = asRecord(data.houses);
  const h1 = asRecord(houses?.H1);
  const moonObj = asRecord(planets?.Moon);
  const sunObj = asRecord(planets?.Sun);

  const nakRaw = moonObj?.nakshatra;
  const genderRaw = String(meta.gender ?? inputMeta?.gender ?? "M").toUpperCase();

  return {
    id: rawId,
    name: String(meta.name ?? inputMeta?.name ?? "Chart").trim() || "Chart",
    dob: String(meta.dob ?? inputMeta?.dob ?? ""),
    time: String(meta.time ?? inputMeta?.time ?? ""),
    place: String(meta.place ?? inputMeta?.place ?? ""),
    timezone: inputMeta?.timezone ?? null,
    gender: genderRaw === "F" ? "F" : "M",
    lagna: extractSign(lagnaObj) ?? extractSign(h1),
    moonSign: extractSign(moonObj),
    sunSign: extractSign(sunObj),
    nakshatra: typeof nakRaw === "string" && nakRaw.trim() ? nakRaw.trim() : undefined,
    activeDasha: extractActiveDasha(data),
    createdAt: new Date().toISOString(),
    data,
  };
}

function safeReadJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues in strict browsers
  }
}

export function KundaliProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const uid = user?.uid ?? null;

  const [kundalis, setKundalis] = useState<SavedKundaliRecord[]>([]);
  const [activeKundaliId, setActiveKundaliId] = useState<string | null>(null);
  const [chartStyle, setChartStyleState] = useState<ChartImageStyle>("north_indian");
  const [hydratedUid, setHydratedUid] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !uid) return;
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      const stored = safeReadJson<StoredKundaliPayload>(storageKeyForUser(uid));
      const records = Array.isArray(stored?.records) ? stored.records : [];
      const active =
        stored?.activeId && records.some((r) => r.id === stored.activeId)
          ? stored.activeId
          : (records[0]?.id ?? null);
      setKundalis(records);
      setActiveKundaliId(active);

      const prefs = safeReadJson<StoredPrefs>(prefsKeyForUser(uid));
      if (prefs?.chartStyle === "south_indian" || prefs?.chartStyle === "north_indian") {
        setChartStyleState(prefs.chartStyle);
      } else {
        setChartStyleState("north_indian");
      }
      setHydratedUid(uid);
    });
    return () => {
      cancelled = true;
    };
  }, [uid, loading]);

  const persistRecords = useCallback(
    (nextRecords: SavedKundaliRecord[], nextActiveId: string | null) => {
      if (!uid) return;
      safeWriteJson(storageKeyForUser(uid), {
        activeId: nextActiveId,
        records: nextRecords,
      } satisfies StoredKundaliPayload);
    },
    [uid],
  );

  const selectKundali = useCallback(
    (id: string) => {
      setActiveKundaliId(id);
      persistRecords(kundalis, id);
    },
    [kundalis, persistRecords],
  );

  const addKundali = useCallback(
    (
      response: KundaliResponse,
      inputMeta?: {
        name?: string;
        dob?: string;
        time?: string;
        place?: string;
        timezone?: string | null;
        gender?: "M" | "F";
      },
    ): SavedKundaliRecord | null => {
      const record = extractKundaliSummary(response, inputMeta);
      if (!record) return null;
      setKundalis((prev) => {
        const filtered = prev.filter((item) => item.id !== record.id);
        const next = [record, ...filtered];
        persistRecords(next, record.id);
        return next;
      });
      setActiveKundaliId(record.id);
      return record;
    },
    [persistRecords],
  );

  const removeKundali = useCallback(
    (id: string) => {
      setKundalis((prev) => {
        const next = prev.filter((item) => item.id !== id);
        const nextActive =
          activeKundaliId === id ? (next[0]?.id ?? null) : activeKundaliId;
        setActiveKundaliId(nextActive);
        persistRecords(next, nextActive);
        return next;
      });
    },
    [activeKundaliId, persistRecords],
  );

  const setChartStyle = useCallback(
    (style: ChartImageStyle) => {
      setChartStyleState(style);
      if (uid) {
        safeWriteJson(prefsKeyForUser(uid), { chartStyle: style } satisfies StoredPrefs);
      }
    },
    [uid],
  );

  const clearLocalCache = useCallback(() => {
    setKundalis([]);
    setActiveKundaliId(null);
    if (uid && typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(storageKeyForUser(uid));
      } catch {
        // Ignore
      }
    }
  }, [uid]);

  const effectiveKundalis = useMemo(
    () => (uid && hydratedUid === uid ? kundalis : []),
    [uid, hydratedUid, kundalis],
  );

  const effectiveActiveId = uid && hydratedUid === uid ? activeKundaliId : null;
  const effectiveChartStyle: ChartImageStyle =
    uid && hydratedUid === uid ? chartStyle : "north_indian";

  const activeKundali = useMemo(
    () =>
      effectiveKundalis.find((item) => item.id === effectiveActiveId) ??
      effectiveKundalis[0] ??
      null,
    [effectiveKundalis, effectiveActiveId],
  );

  const value = useMemo<KundaliContextValue>(
    () => ({
      kundalis: effectiveKundalis,
      activeKundali,
      activeKundaliId: activeKundali?.id ?? null,
      hydrated: Boolean(uid && hydratedUid === uid),
      chartStyle: effectiveChartStyle,
      selectKundali,
      addKundali,
      removeKundali,
      setChartStyle,
      clearLocalCache,
    }),
    [
      effectiveKundalis,
      activeKundali,
      uid,
      hydratedUid,
      effectiveChartStyle,
      selectKundali,
      addKundali,
      removeKundali,
      setChartStyle,
      clearLocalCache,
    ],
  );

  return <KundaliContext.Provider value={value}>{children}</KundaliContext.Provider>;
}

export function useKundali(): KundaliContextValue {
  const ctx = useContext(KundaliContext);
  if (!ctx) {
    throw new Error("useKundali must be used within a KundaliProvider");
  }
  return ctx;
}
