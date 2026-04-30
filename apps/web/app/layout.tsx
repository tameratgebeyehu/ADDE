import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { colors } from "../../../packages/ui/src/tokens";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "ADDE | Ethiopia's Trust-First Marketplace",
  description: "Buy and sell directly with verified users. No middlemen, full trust.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${manrope.variable} font-body bg-background text-foreground antialiased`}>
        {children}
      </body>
    </html>
  );
}
