import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { AppShell } from "@/components/layout/AppShell";
import { LoadingState } from "@/components/ui/States";

export default function ChatPage() {
  return (
    <AppShell pageTitle="AI Astrologer">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-6 pt-8">
            <LoadingState label="Preparing your consultation..." />
          </div>
        }
      >
        <RequireAuth nextPath="/chat">
          <ChatWorkspace />
        </RequireAuth>
      </Suspense>
    </AppShell>
  );
}
