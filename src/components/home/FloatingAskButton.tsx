import Link from "next/link";
import { Sparkles } from "lucide-react";

export function FloatingAskButton() {
  return (
    <Link
      href="/chat"
      aria-label="Ask the AI astrologer"
      className="fixed right-5 bottom-24 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-background shadow-lg shadow-gold/30 transition-transform hover:scale-105 lg:right-10 lg:bottom-10"
    >
      <Sparkles size={22} />
    </Link>
  );
}
