import type { Metadata } from "next";
import { Space_Mono, Syne } from "next/font/google";
import "./globals.css";

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  variable: "--font-space-mono",
  subsets: ["latin"],
  display: "swap",
});

const syne = Syne({
  weight: ["400", "600", "700", "800"],
  variable: "--font-syne",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Alpha Scanner | Powered by Birdeye Data API",
  description:
    "Real-time Solana token intelligence — new listings, trending tokens, whale tracking, and alpha signals. Built for Birdeye BIP Competition Sprint 2.",
  keywords: ["Solana", "DeFi", "token scanner", "Birdeye", "alpha", "whale tracker"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceMono.variable} ${syne.variable} h-full`}
    >
      <body className="min-h-full" style={{ backgroundColor: "#0a0c10", color: "#e2e8f0" }} suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
