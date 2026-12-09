import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/home/DashboardClient";

export default function HomePage() {
  return (
    <AppShell pageTitle="Home">
      <DashboardClient />
    </AppShell>
  );
}
