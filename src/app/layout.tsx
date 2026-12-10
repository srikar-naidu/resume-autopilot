import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const display = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const accent = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Resume Autopilot — upload once, stay razor-sharp",
  description:
    "Turn your résumé into a living career record, sync proof from GitHub, and ship a strictly one-page PDF in your original template.",
};

export const viewport: Viewport = {
  themeColor: "#121111",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${sans.variable} ${display.variable} ${accent.variable} ${mono.variable} antialiased`}>{children}</body>
    </html>
  );
}
