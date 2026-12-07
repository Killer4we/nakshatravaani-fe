import type { HomeData } from "@/types/home";

/**
 * Placeholder content shaped like the eventual API response. Swap the
 * `get*` functions in `@/lib/api` (once the backend contract exists) to
 * fetch real data — components should not need to change.
 */
export const mockHomeData: HomeData = {
  celestialHighlights: [
    {
      id: "aura-of-the-week",
      eyebrow: "Weekly Energy",
      title: "Aura of the Week",
      gradient:
        "radial-gradient(circle at 50% 55%, #3a6bdb 0%, #1b2f7a 18%, #6b2a9e 38%, #a3315a 58%, #0b0a14 80%)",
      ctaLabel: "Explore",
      href: "/reports/aura-of-the-week",
    },
    {
      id: "lunar-transit",
      eyebrow: "This Month",
      title: "Lunar Transit Map",
      gradient:
        "radial-gradient(circle at 60% 40%, #2a6f8f 0%, #15375c 25%, #0c1b33 55%, #05070f 80%)",
      ctaLabel: "Explore",
      href: "/reports/lunar-transit",
    },
    {
      id: "retrograde-watch",
      eyebrow: "Alert",
      title: "Retrograde Watch",
      gradient:
        "radial-gradient(circle at 45% 50%, #b8792f 0%, #7a3a1e 25%, #3b1830 55%, #0a0710 80%)",
      ctaLabel: "Explore",
      href: "/reports/retrograde-watch",
    },
  ],
  dailyHoroscope: {
    zodiacSign: "Aries",
    date: "2026-11-14",
    alignment: "favorable",
    alignmentLabel: "Favorable Alignment",
    summary:
      "Today, the North Node activates your {highlight}. A forgotten passion resurfaces—listen to the cosmic whisper.",
    highlightPhrase: "House of Creativity",
    luckScore: 88,
    rulingPlanet: "Mars",
  },
  sacredServices: [
    {
      id: "personalized-horoscope",
      icon: "BookOpen",
      accent: "indigo",
      title: "Personalized Horoscope",
      description: "Deep dive into your birth chart transits for the week ahead.",
      href: "/services/personalized-horoscope",
    },
    {
      id: "ai-astrologer",
      icon: "BrainCircuit",
      accent: "amber",
      title: "AI Astrologer",
      description: "Ask anything about your career, love life, or finances.",
      href: "/chat",
    },
    {
      id: "gemstone-guidance",
      icon: "Gem",
      accent: "navy",
      title: "Gemstone Guidance",
      description: "Find the right stone to strengthen your weak planets.",
      href: "/services/gemstone-guidance",
    },
    {
      id: "panchang-today",
      icon: "Sparkles",
      accent: "amber",
      title: "Today's Panchang",
      description: "Auspicious timings, tithi, and nakshatra for today.",
      href: "/services/panchang",
    },
  ],
  detailedReports: [
    {
      id: "marriage",
      icon: "Church",
      accent: "neutral",
      title: "Marriage Report",
      description: "Timeline & marital bliss analysis.",
      href: "/reports/marriage",
    },
    {
      id: "educational",
      icon: "GraduationCap",
      accent: "navy",
      title: "Educational Report",
      description: "Academic path & competitive exams.",
      href: "/reports/educational",
    },
    {
      id: "loyalty",
      icon: "ShieldCheck",
      accent: "amber",
      title: "Loyalty Report",
      description: "Deep trust & partnership honesty.",
      href: "/reports/loyalty",
    },
    {
      id: "career-wealth",
      icon: "Wallet",
      accent: "neutral",
      title: "Career & Wealth",
      description: "Financial destiny & promotion peaks.",
      href: "/reports/career-wealth",
    },
    {
      id: "health",
      icon: "Briefcase",
      accent: "amber",
      title: "Health",
      description: "Vitality trends & ayurvedic balance.",
      href: "/reports/health",
    },
    {
      id: "overall-life",
      icon: "Activity",
      accent: "neutral",
      title: "Overall Life",
      description: "360° view of your karmic timeline.",
      href: "/reports/overall-life",
    },
  ],
  premiumOffer: {
    id: "divine-soul-partner",
    icon: "Gem",
    title: "Divine Soul Partner Report",
    description: "The ultimate blueprint of your cosmic twin flame.",
    ctaLabel: "Get Access",
    href: "/reports/divine-soul-partner",
  },
};
