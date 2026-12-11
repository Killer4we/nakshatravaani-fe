import { Sparkles } from "lucide-react";
import { Suspense } from "react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";

export function LoginScreen() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold/15 text-gold glow-gold">
            <Sparkles size={24} strokeWidth={1.6} />
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-[0.22em] uppercase text-gold gold-text-glow">
            Nakshatra Vani
          </h1>
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-muted">
            The Celestial Observer
          </p>
        </div>

        <div className="glass-card rounded-[2rem] p-8 glow-starlight">
          <h2 className="font-serif text-2xl text-foreground">Enter Your Portal</h2>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-foreground-variant">
            Sign in with your Google account to access your saved Kundalis, D1–D60 charts,
            celestial reports, and live AI Astrologer.
          </p>
          <Suspense
            fallback={
              <button
                type="button"
                disabled
                className="flex w-full items-center justify-center gap-3 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background opacity-70"
              >
                Continue with Google
              </button>
            }
          >
            <GoogleSignInButton />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
