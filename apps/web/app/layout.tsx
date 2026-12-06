// Root layout for the Next.js app. Wraps every page with the HTML shell,
// global styles, and a header that shows sign-in or sign-out.
import type { Metadata } from "next";
import { currentUserId } from "@project/auth";
import SignOutButton from "@/components/SignOutButton";
import "./globals.css";
import { Instrument_Sans, Inter, Source_Code_Pro } from "next/font/google";
import { SignInIcon } from "@phosphor-icons/react/ssr";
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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const userId = await currentUserId();

  return (
    <html lang="en" className={cn(instrumentSans.variable, inter.variable, sourceCodePro.variable)}>
      <body className="mx-auto max-w-2xl px-4 py-10 antialiased">
        <header className="mb-8 flex justify-end gap-4 text-sm">
          {userId ? (
            <>
              <a href="/feed" className="text-brand underline underline-offset-2">Feed</a>
              <a href="/profile" className="text-brand underline underline-offset-2">Profile</a>
              <SignOutButton />
            </>
          ) : (
            <a href="/login" className="inline-flex items-center gap-1.5 text-brand underline underline-offset-2">
              <SignInIcon aria-hidden="true" className="size-4" />
              Sign in
            </a>
          )}
        </header>
        {children}
      </body>
    </html>
  );
}
