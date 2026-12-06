import type { Metadata } from "next";
import "./globals.css";
import { Instrument_Sans, Inter, Source_Code_Pro } from "next/font/google";
import { cn } from "@/lib/utils";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
});
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});
const sourceCodePro = Source_Code_Pro({
  subsets: ["latin"],
  weight: "500",
  variable: "--font-source-code-pro",
});

export const metadata: Metadata = {
  title: "Starter Skeleton",
  description: "C12 Fall 2026 — every layer exists; the weeks make them deep.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(instrumentSans.variable, inter.variable, sourceCodePro.variable)}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
