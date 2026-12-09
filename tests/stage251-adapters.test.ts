import assert from "node:assert/strict";
import test from "node:test";
import {
  CURATED_EVENT_LOCATIONS,
  filterCuratedLocations,
  isValidMatchingId,
  toEventLocationPayload,
} from "../src/features/chat/curated-locations";
import {
  adaptVimshottariDasha,
  DASHA_TIMEZONE_POLICY,
  getUtcTodayIso,
} from "../src/features/kundali/adapters/dasha-adapter";
import { adaptExtendedVedic } from "../src/features/kundali/adapters/kundali-adapter";
import { adaptStrengthData } from "../src/features/kundali/adapters/strength-adapter";
import {
  adaptCareerReport,
  adaptDomainReport,
  adaptMarriageReport,
  extractMatchingSummary,
} from "../src/features/reports/adapters/report-adapter";

// ── Dasha Adapter Tests ──────────────────────────────────────────────────────

test("Dasha adapter handles missing/malformed dasha payload safely without inventing dates", () => {
  const empty = adaptVimshottariDasha(null);
  assert.equal(empty.available, false);
  assert.deepEqual(empty.mahadashas, []);
  assert.equal(empty.currentMahadasha, null);
  assert.equal(empty.timezonePolicy, DASHA_TIMEZONE_POLICY);

  const malformed = adaptVimshottariDasha({
    vimshottari: { mahadasha: ["not-an-object", { planet: "" }, { start: "2020-01-01" }] },
  });
  assert.equal(malformed.available, false);
  assert.deepEqual(malformed.mahadashas, []);
});

test("Dasha adapter preserves chronological order, handles incomplete AD/PD hierarchy, and evaluates UTC date status", () => {
  const res = adaptVimshottariDasha(
    {
      vimshottari: {
        mahadasha: [
          {
            planet: "Mercury",
            start: "2022-01-01",
            end: "2039-01-01",
            years: 17.0,
            antardasha: [
              {
                planet: "Saturn",
                start: "2026-05-10",
                end: "2029-01-17",
                pratyantardasha: [
                  { planet: "Saturn", start: "2026-05-10", end: "2026-10-15" },
                  { planet: "Mercury", start: "2026-10-16", end: "2027-02-20" },
                ],
              },
              {
                planet: "Mercury",
                start: "2022-01-01",
                end: "2024-05-01",
                // Incomplete hierarchy: no pratyantardasha array
              },
            ],
          },
          {
            planet: "Saturn",
            start: "2003-01-01",
            end: "2021-12-31",
            years: 19.0,
            antardasha: [],
          },
        ],
      },
      remedies: {
        current_dasha: { maha: "Mercury", antar: "Saturn", pratyar: "Mercury" },
      },
    },
    { referenceDateIso: "2026-12-10" },
  );

  assert.equal(res.available, true);
  assert.equal(res.hasIncompleteHierarchy, true);
  assert.equal(res.mahadashas.length, 2);
  // Out-of-order backend items sorted chronologically
  assert.equal(res.mahadashas[0].planet, "Saturn");
  assert.equal(res.mahadashas[0].status, "completed");
  assert.equal(res.mahadashas[1].planet, "Mercury");
  assert.equal(res.mahadashas[1].status, "current");
  assert.equal(res.mahadashas[1].antardashas[0].planet, "Mercury");
  assert.equal(res.mahadashas[1].antardashas[0].status, "completed");
  assert.equal(res.mahadashas[1].antardashas[1].planet, "Saturn");
  assert.equal(res.mahadashas[1].antardashas[1].status, "current");
  assert.equal(res.currentMahadasha, "Mercury");
  assert.equal(res.currentAntardasha, "Saturn");
  assert.equal(res.currentPratyantardasha, "Mercury");

  const today = getUtcTodayIso(new Date("2026-12-10T23:50:00Z"));
  assert.equal(today, "2026-12-10");
});

// ── Strength, BAV, SAV & House Tests ─────────────────────────────────────────

test("Strength adapter preserves zero values, partial Shadbala components, and canonical H1-H12 BAV/SAV mappings", () => {
  const adapted = adaptStrengthData({
    strengths: {
      Sun: {
        strength: 0,
        label: "Very Weak",
        house: 1,
        sign: "Aries",
        shadbala: { naisargika: 100.0, kala: 50.0, drik: 75.0 },
      },
      BrokenPlanet: { strength: "NaN", shadbala: { kala: "bad" } },
    },
    houses: {
      H8: { sign: "Scorpio", lord: "Mars", planets: ["Saturn"] },
      H1: { sign: "Aries", lord: "Mars", planets: [] },
    },
    house_strengths: {
      H1: {
        strength: 42,
        label: "Average",
        net_aspect: 1,
        sav: 28,
        sav_label: "Average",
        bav: { Sun: 0, Moon: 4, Saturn: 2 },
      },
      H8: {
        strength: 0,
        label: "Very Weak",
        net_aspect: -2,
        sav: 0,
        sav_label: "N/A",
        bav: { Sun: 0, Moon: 0, Saturn: 5 },
      },
    },
  });

  assert.equal(adapted.hasPlanetStrengths, true);
  assert.equal(adapted.planetStrengths.length, 1);
  assert.equal(adapted.planetStrengths[0].strength, 0);
  assert.equal(adapted.hasPartialShadbalaOnly, true);
  assert.deepEqual(adapted.shadbalaComponentKeys, ["naisargika", "kala", "drik"]);

  assert.equal(adapted.hasBav, true);
  assert.deepEqual(adapted.bavPlanets, ["Sun", "Moon", "Saturn"]);
  assert.equal(adapted.bavRows[0].houseKey, "H1");
  assert.equal(adapted.bavRows[0].values.Sun, 0);
  assert.equal(adapted.bavRows[7].houseKey, "H8");
  assert.equal(adapted.bavRows[7].values.Saturn, 5);

  assert.equal(adapted.hasSav, true);
  assert.equal(adapted.savRows[7].sav, 0);
  assert.equal(adapted.savTotal, 28);
  assert.equal(adapted.savMax, 28);
});

// ── Extended Vedic Tests ─────────────────────────────────────────────────────

test("Extended Vedic adapter handles missing karakas, Upagrahas without house, partial KP, and Argala/Virodhargala", () => {
  const empty = adaptExtendedVedic({});
  assert.equal(empty.karakas.length, 0);
  assert.equal(empty.specialLagnas.available, false);
  assert.equal(empty.upagrahas.available, false);
  assert.equal(empty.avasthas.available, false);
  assert.equal(empty.bhriguBindu.available, false);
  assert.equal(empty.argala.available, false);
  assert.equal(empty.kp.available, false);

  const partial = adaptExtendedVedic({
    karakas: {
      Darakaraka: { planet: "Sun", deg_in_sign: 0.12, rank: 7 },
      Atmakaraka: { planet: "Saturn", deg_in_sign: 28.79, rank: 1 },
    },
    upagrahas: {
      Gulika: { name: "Gulika (Mandi)", sign: "Scorpio", degree_in_sign: 23.83 },
    },
    argala: {
      H6: {
        house: 6,
        net_score: 3.5,
        label: "Strongly Supported",
        argalas: [
          {
            from_house: 9,
            giving_planets: ["Jupiter"],
            obstruct_house: 8,
            obstruct_planets: ["Saturn"],
          },
        ],
      },
      summary: { strong_houses: [6], interpretation: "H6 supported" },
    },
    kp_data: {
      planet_kp: {
        Sun: { star_lord: "Sun", sub_lord: "Rahu", sub_sub_lord: "Mercury" },
      },
      ruling_planets: { day_lord: "Moon", strongest: "Saturn" },
    },
  });

  assert.equal(partial.karakas[0].role, "Atmakaraka");
  assert.equal(partial.upagrahas.items[0].house, null);
  assert.equal(partial.argala.houses[0].interventions[0].obstructHouse, 8);
  assert.equal(partial.kp.sourceKey, "kp_data");
  assert.deepEqual(partial.kp.availableSubsections, [
    "Planetary Sub-Lords",
    "Ruling Planets",
  ]);
});

// ── Domain Report Adapter Tests ──────────────────────────────────────────────

test("Marriage report adapter keeps interpretive stress factors strictly non-probabilistic and preserves unknown sections", () => {
  const marriage = adaptMarriageReport({
    summary: {
      score: 87.0,
      label: "Very Strong Marriage",
      post_marriage_outlook: "decline",
      divorce_vulnerability: {
        score: 2,
        max: 10,
        label: "low",
        factors: ["H7 Saturn in own sign mitigates major friction"],
      },
    },
    breakdown: {
      h7_lord: { score: 14, max: 20, adds: { seventh_lord_strong: true }, subs: {} },
    },
    custom_unmapped_section: { note: "Preserve me cleanly" },
  });

  assert.equal(marriage.score, 87.0);
  assert.equal(marriage.interpretiveStressFactors?.score, 2);
  assert.equal(marriage.interpretiveStressFactors?.max, 10);
  assert.equal(marriage.unknownSections.length, 1);
  assert.equal(marriage.unknownSections[0].key, "custom_unmapped_section");
});

test("Career report adapter only flags hasBothScores when backend supplies numeric business & service scores", () => {
  const withoutScores = adaptCareerReport({
    overall_score: 50.7,
    career_strength: "Average",
    business_vs_service: { verdict: "Narrative only" },
    unexpected_career_block: ["Item A"],
  });
  assert.equal(withoutScores.businessVsService?.hasBothScores, false);
  assert.equal(withoutScores.unknownSections[0].key, "unexpected_career_block");

  const withScores = adaptCareerReport({
    overall_score: 65,
    business_vs_service: {
      verdict: "Strong Business",
      business_score: 31,
      service_score: 4,
      differential: 27,
    },
  });
  assert.equal(withScores.businessVsService?.hasBothScores, true);
  assert.equal(withScores.businessVsService?.businessScore, 31);
  assert.equal(withScores.businessVsService?.serviceScore, 4);
});

test("Domain report adapter avoids inventing scores and preserves unknown sections across Health & Life Overview", () => {
  const missingScore = adaptDomainReport("wealth", {
    label: "Narrative only",
    narrative: "Effort shapes financial flow.",
    extra_vedic_note: "Preserved intact",
  });
  assert.equal(missingScore.score, null);
  assert.equal(missingScore.maxScore, null);
  assert.equal(missingScore.unknownSections[0].key, "extra_vedic_note");

  const health = adaptDomainReport("health", {
    report_type: "health",
    score: 53,
    max_score: 100,
    label: "Moderate Health",
    ayurvedic_dosha: { primary_dosha: "Kapha", dosha_scores: { Kapha: 6 }, dosha_percentages: { Kapha: 100 } },
    vulnerable_areas: [{ source: "H6", sign: "Sagittarius", body_area: "Hips", reason: "H6 theme" }],
  });
  assert.equal(health.healthExtras?.ayurvedicDosha?.primaryDosha, "Kapha");
  assert.equal(health.healthExtras?.vulnerableAreas[0].bodyArea, "Hips");
});

// ── Matching & Curated Event Location Helpers ────────────────────────────────

test("Matching summary and curated location helpers preserve exact backend contracts", () => {
  const match = extractMatchingSummary({
    _id: "6921abc123",
    total_score: 72.5,
    max_score: 100,
    verdict: "Favorable Match",
    filters: { passed: true, failed_filters: [], details: { nadi: { filter: "Nadi", passed: true, reason: "Cleared" } } },
    layers: [{ layer: "Stability", layer_key: "stability", score: 80, max_score: 100, percentage: 80 }],
  });
  assert.equal(match.matchingId, "6921abc123");
  assert.equal(match.totalScore, 72.5);
  assert.equal(match.layers.length, 1);

  assert.equal(isValidMatchingId("match_abc-123"), true);
  assert.equal(isValidMatchingId("../evil"), false);
  assert.equal(isValidMatchingId(""), false);

  const mumbaiMatches = filterCuratedLocations("mumbai");
  assert.equal(mumbaiMatches.length, 1);
  const payload = toEventLocationPayload(CURATED_EVENT_LOCATIONS[0]);
  assert.equal(typeof payload.latitude, "number");
  assert.equal(typeof payload.longitude, "number");
  assert.equal(typeof payload.timezone, "string");
});

test("Dasha adapter date-boundary policy: date-only periods are inclusive of start and end dates", () => {
  const raw = {
    vimshottari: {
      mahadasha: [
        {
          planet: "Venus",
          start: "2026-12-10",
          end: "2046-12-10",
          antardasha: [{ planet: "Venus", start: "2026-12-10", end: "2030-04-10" }],
        },
        { planet: "Sun", start: "2020-12-10", end: "2026-12-09" },
      ],
    },
  };
  const day = (iso: string) => adaptVimshottariDasha(raw, { referenceDateIso: iso });

  // Day before boundary: Sun still current, Venus future
  const before = day("2026-12-09");
  assert.equal(before.mahadashas.find((m) => m.planet === "Sun")?.status, "current");
  assert.equal(before.mahadashas.find((m) => m.planet === "Venus")?.status, "future");

  // Exact boundary date: Sun completed, Venus current (start inclusive)
  const on = day("2026-12-10");
  assert.equal(on.mahadashas.find((m) => m.planet === "Sun")?.status, "completed");
  assert.equal(on.mahadashas.find((m) => m.planet === "Venus")?.status, "current");
  assert.equal(on.currentMahadasha, "Venus");

  // Invalid reference date falls back to UTC today (never throws)
  const fallback = adaptVimshottariDasha(raw, { referenceDateIso: "not-a-date" });
  assert.match(fallback.referenceDateIso, /^\d{4}-\d{2}-\d{2}$/);

  // The same instant maps to different calendar dates across timezones; the adapter uses UTC.
  const instant = new Date("2026-12-09T20:00:00Z");
  assert.equal(getUtcTodayIso(instant), "2026-12-09");
});

import {
  adaptArudhaPadas,
  adaptRemedies,
} from "../src/features/kundali/adapters/analysis-adapter";

test("Arudha Padas adapter parses A1-A12, Upapada, missing fields, and preserves unknown sections", () => {
  const empty = adaptArudhaPadas(null);
  assert.equal(empty.available, false);
  assert.deepEqual(empty.padas, []);

  const parsed = adaptArudhaPadas({
    arudha_padas: {
      A12: { arudha_sign: "Aries", house: 12, house_sign: "Gemini", lord: "Mercury", lord_sign: "Taurus", distance: 12, rule: "standard" },
      A1: { arudha_sign: "Pisces", house: 1, house_sign: "Cancer", lord: "Moon", lord_sign: "Scorpio", distance: 5, rule: "standard" },
    },
    upapada: {
      arudha_sign: "Aries",
      house: 12,
      house_sign: "Gemini",
      upapada_lord: "Mars",
      upapada_lord_dignity: "neutral",
      second_from_upapada: "Taurus",
      second_from_upapada_lord: "Venus",
    },
    extra_pada_note: "Preserved cleanly",
  });

  assert.equal(parsed.available, true);
  assert.equal(parsed.padas[0].code, "A1");
  assert.equal(parsed.padas[1].code, "A12");
  assert.equal(parsed.upapada?.upapadaLord, "Mars");
  assert.equal(parsed.unknownSections[0].key, "extra_pada_note");
});

test("Remedies adapter structures afflicted planets, priority remedies, gem conflicts, and unknown sections", () => {
  const empty = adaptRemedies({});
  assert.equal(empty.available, false);

  const parsed = adaptRemedies({
    lagna_sign: "Cancer",
    lagna_lord: "Moon",
    yogakaraka: "Mars",
    current_dasha: { maha: "Mercury", antar: "Saturn", pratyar: "" },
    summary: { total_afflicted: 1, severe_count: 0, moderate_count: 1, mild_count: 0 },
    afflicted_planets: [
      { planet: "Moon", severity: "moderate", severity_score: 5, strength: 38, house: 5, reasons: ["Debilitated"] },
    ],
    priority_remedies: [
      {
        rank: 1,
        planet: "Mercury",
        severity: "mild",
        wearing_type: "dasha_only",
        gem: "Emerald (Panna)",
        mantra: "Om Budhaya Namah",
        charity: "Donate green moong dal",
        fasting: "Wednesday",
      },
    ],
    gem_conflicts: [
      { gem_1: "Pearl", gem_2: "Blue Sapphire", reason: "Moon & Saturn", advice: "Do NOT wear together" },
    ],
    general_advice: ["Perform Navagraha Puja periodically."],
    custom_remedy_block: { note: "Preserved" },
  });

  assert.equal(parsed.available, true);
  assert.equal(parsed.lagnaSign, "Cancer");
  assert.equal(parsed.priorityRemedies[0].gem, "Emerald (Panna)");
  assert.equal(parsed.gemConflicts[0].gem1, "Pearl");
  assert.equal(parsed.generalAdvice.length, 1);
  assert.equal(parsed.unknownSections[0].key, "custom_remedy_block");
});
