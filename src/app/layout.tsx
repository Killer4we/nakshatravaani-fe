import type { Metadata } from "next";
import { Manrope, Noto_Serif } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import { KundaliProvider } from "@/contexts/KundaliContext";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const notoSerif = Noto_Serif({
  variable: "--font-noto-serif",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Nakshatra Vani — The Celestial Observer",
  description:
    "Your personal Vedic astrology companion — Kundali charts, Guna Milan matching, reports, and AI Astrologer.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${notoSerif.variable} antialiased`}
    >
      <body className="min-h-screen bg-background text-foreground">
        <AuthProvider>
          <KundaliProvider>{children}</KundaliProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
