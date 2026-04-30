import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { colors } from "../../../packages/ui/src/tokens";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: {
    default: "ADDE | Ethiopia's Leading Trust-First Marketplace",
    template: "%s | ADDE Marketplace"
  },
  description: "The most secure peer-to-peer marketplace in Ethiopia. Buy and sell directly with verified users using ADDE Pay and QR Handshake technology. Zero fraud, 100% trust.",
  keywords: ["Ethiopia Marketplace", "ADDE Pay", "Sell in Addis Ababa", "Verified Sellers Ethiopia", "Trust Marketplace"],
  authors: [{ name: "ADDE Team" }],
  viewport: "width=device-width, initial-scale=1",
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png" },
      { url: "/icon.png", type: "image/png" }
    ],
    apple: "/icon.png",
  },
};

import SystemProvider from "../components/providers/SystemProvider";
import BroadcastTicker from "../components/layout/BroadcastTicker";
import AIConcierge from "../components/AIConcierge";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${manrope.variable} font-body bg-background text-foreground antialiased`}>
        <BroadcastTicker />
        <SystemProvider>
          {children}
        </SystemProvider>
        <AIConcierge />
      </body>
    </html>
  );
}
