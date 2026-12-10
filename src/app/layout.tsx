import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const display = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: "Resume Autopilot — career record, not a template mill",
  description:
    "Maintain a structured career record, sync evidence from GitHub, and generate a strictly one-page resume in your original template.",
};

export const viewport: Viewport = {
  themeColor: "#121111",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${sans.variable} ${display.variable} ${mono.variable} antialiased`}>{children}</body>
    </html>
  );
}
