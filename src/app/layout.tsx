import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { foundation } from "@/lib/content";
import { siteUrl } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${foundation.name} — ${foundation.tagline}`, template: `%s | ${foundation.shortName}` },
  description: foundation.purpose,
  applicationName: foundation.name,
  keywords: ["charity", "foundation", "Ghana", "orphanage outreach", "education support", "youth mentorship", "community development", "donate"],
  openGraph: {
    type: "website",
    siteName: foundation.name,
    title: `${foundation.name} — ${foundation.tagline}`,
    description: foundation.purpose,
    url: siteUrl,
    locale: "en_GH",
  },
  twitter: { card: "summary_large_image", title: foundation.name, description: foundation.tagline },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#0c2340", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
