import { Sparkles } from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

export function LoginScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <Sparkles className="text-gold" size={28} strokeWidth={1.5} />
          <h1 className="font-serif text-2xl text-foreground">Nakshatra Vani</h1>
          <p className="text-sm text-muted">Sign in to see your personal transits.</p>
        </div>

        <div className="rounded-3xl bg-surface p-8">
          <GoogleSignInButton />
        </div>
      </div>
    </main>
  );
}
