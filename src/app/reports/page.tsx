import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AppShell } from "@/components/layout/AppShell";
import { ReportsWorkspace } from "@/components/reports/ReportsWorkspace";
import { LoadingState } from "@/components/ui/States";

export default function ReportsPage() {
  return (
    <AppShell pageTitle="Reports">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 pt-8">
            <LoadingState label="Verifying your celestial session..." />
          </div>
        }
      >
        <RequireAuth nextPath="/reports">
          <ReportsWorkspace />
        </RequireAuth>
      </Suspense>
    </AppShell>
  );
}
