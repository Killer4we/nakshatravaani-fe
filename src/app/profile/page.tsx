import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileWorkspace } from "@/components/profile/ProfileWorkspace";
import { LoadingState } from "@/components/ui/States";

export default function ProfilePage() {
  return (
    <AppShell pageTitle="Profile">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-6 pt-8">
            <LoadingState label="Loading your celestial profile..." />
          </div>
        }
      >
        <RequireAuth nextPath="/profile">
          <ProfileWorkspace />
        </RequireAuth>
      </Suspense>
    </AppShell>
  );
}
