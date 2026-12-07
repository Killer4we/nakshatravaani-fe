export interface CelestialHighlight {
  id: string;
  eyebrow: string;
  title: string;
  /** CSS background-image gradient used until real artwork comes from the backend. */
  gradient: string;
  ctaLabel: string;
  href: string;
}

export type Alignment = "favorable" | "challenging" | "neutral";

export interface DailyHoroscope {
  zodiacSign: string;
  date: string;
  alignment: Alignment;
  alignmentLabel: string;
  summary: string;
  highlightPhrase: string;
  luckScore: number;
  rulingPlanet: string;
}

export type IconAccent = "navy" | "amber" | "neutral" | "indigo";

export interface SacredService {
  id: string;
  icon: string;
  accent: IconAccent;
  title: string;
  description: string;
  href: string;
}

export interface DetailedReport {
  id: string;
  icon: string;
  accent: IconAccent;
  title: string;
  description: string;
  href: string;
}

export interface PremiumOffer {
  id: string;
  icon: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
}

export interface HomeData {
  celestialHighlights: CelestialHighlight[];
  dailyHoroscope: DailyHoroscope;
  sacredServices: SacredService[];
  detailedReports: DetailedReport[];
  premiumOffer: PremiumOffer;
}
