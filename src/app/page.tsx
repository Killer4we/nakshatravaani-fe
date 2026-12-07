import { AppShell } from "@/components/layout/AppShell";
import { CelestialHighlights } from "@/components/home/CelestialHighlights";
import { DailyHoroscope } from "@/components/home/DailyHoroscope";
import { SacredServices } from "@/components/home/SacredServices";
import { DetailedReports } from "@/components/home/DetailedReports";
import { DivineSoulBanner } from "@/components/home/DivineSoulBanner";
import { FloatingAskButton } from "@/components/home/FloatingAskButton";
import { mockHomeData } from "@/data/mock/home";

export default function HomePage() {
  const data = mockHomeData;

  return (
    <AppShell pageTitle="Home">
      <div className="lg:mx-auto lg:max-w-6xl lg:px-10">
        <CelestialHighlights items={data.celestialHighlights} />

        <div className="lg:flex lg:items-start lg:gap-10">
          <div className="lg:min-w-0 lg:flex-1">
            <DailyHoroscope data={data.dailyHoroscope} />
            <SacredServices items={data.sacredServices} />
            <DetailedReports items={data.detailedReports} />
          </div>

          <aside className="hidden lg:block lg:w-80 lg:shrink-0 lg:pt-10 xl:w-96">
            <div className="sticky top-24">
              <DivineSoulBanner offer={data.premiumOffer} />
            </div>
          </aside>
        </div>
      </div>

      <div className="px-6 pb-10 sm:px-8 lg:hidden">
        <DivineSoulBanner offer={data.premiumOffer} />
      </div>

      <FloatingAskButton />
    </AppShell>
  );
}
