import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { KundaliWorkspace } from "@/components/kundali/KundaliWorkspace";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState } from "@/components/ui/States";

export default function KundaliPage() {
  return (
    <AppShell pageTitle="Kundali">
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-6 pt-8">
            <LoadingState label="Verifying your celestial session..." />
          </div>
        }
      >
        <RequireAuth nextPath="/kundali">
          <KundaliWorkspace />
        </RequireAuth>
      </Suspense>
    </AppShell>
  );
}
