import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  CalendarBlankIcon,
  ShieldCheckIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/ssr";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Campus Hub",
  description: "Meet classmates, discover campus activities, and find your community across CUNY.",
};

const features = [
  {
    title: "Who's Down? Hangouts",
    description: "Find classmates to grab lunch, coffee, or study between classes.",
    icon: UsersThreeIcon,
    iconClassName: "bg-success text-success-foreground",
  },
  {
    title: "Campus-Filtered Feed",
    description: "Filter posts and events by Lehman, Hunter, CCNY, Baruch, and more.",
    icon: CalendarBlankIcon,
    iconClassName: "bg-accent text-accent-foreground",
  },
  {
    title: "Verified .cuny.edu Only",
    description: "A student-only community built for CUNY students by students.",
    icon: ShieldCheckIcon,
    iconClassName: "bg-success text-success-foreground",
  },
];

export default function Home() {
  return (
    <div className="bg-card">
      <main>
        <section aria-labelledby="landing-title" className="relative isolate px-5 py-10 sm:px-8 sm:py-12 lg:py-14">
          <Image
            src="/landing/club-fair.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-20 object-cover object-center"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-br from-brand/85 via-secondary/65 to-primary/65" />
          <div className="mx-auto max-w-4xl rounded-lg border bg-card px-5 py-8 text-center sm:px-10 sm:py-9">
            <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              The CUNY Student Engagement Platform
            </p>
            <h1 id="landing-title" className="mt-4 text-brand">
              Don't just attend. <span className="text-primary">Belong.</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Connect with fellow freshmen and transfers, discover campus events, and turn quiet gaps
              between classes into real friendships with your verified <span className="font-mono text-xs">.cuny.edu</span> email.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/auth/signup" className={buttonVariants({ size: "lg", className: "h-11 px-6" })}>
                Join with .cuny.edu
              </Link>
              <a href="#features" className={buttonVariants({ variant: "outline", size: "lg", className: "h-11 px-6 text-secondary" })}>
                How It Works
              </a>
            </div>
          </div>
        </section>

        <section id="features" aria-labelledby="features-title" className="mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-12">
          <h2 id="features-title" className="text-brand sm:text-[2rem]">Everything you need to feel at home</h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Simple tools designed to close the campus loneliness gap.
          </p>
          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {features.map(({ title, description, icon: Icon, iconClassName }) => (
              <article key={title} className="rounded-lg border bg-muted/70 p-5 sm:p-6">
                <span className={`inline-grid size-11 place-items-center rounded-md ${iconClassName}`}>
                  <Icon aria-hidden="true" className="size-5" weight="bold" />
                </span>
                <h3 className="mt-3 font-heading text-lg font-semibold text-secondary">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="campuses" aria-labelledby="campuses-title" className="border-y bg-muted/70 px-5 py-9 sm:px-8 lg:py-11">
          <div className="mx-auto grid max-w-5xl overflow-hidden rounded-lg bg-brand text-white md:grid-cols-[5fr_7fr]">
            <div className="relative aspect-video md:aspect-auto md:min-h-60">
              <Image
                src="/landing/campus-quad.jpg"
                alt="Students spending time on a leafy campus quad"
                fill
                sizes="(min-width: 1088px) 427px, (min-width: 768px) 42vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="self-center px-6 py-7 sm:p-8">
              <h2 id="campuses-title" className="text-xl sm:text-2xl">A More Connected Campus Community</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/90 sm:text-base">
                College can feel overwhelming when you're new or commuting. Campus Hub makes it
                easier to meet peers at Lehman and across CUNY.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <Link href="/auth/signup" className={buttonVariants({ size: "lg", className: "h-10 px-5 focus-visible:ring-white" })}>
                  Create Free Account
                </Link>
                <span className="text-xs font-medium text-white/90">
                  Requires a <span className="font-mono">.cuny.edu</span> email
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-5 text-xs sm:px-8">
        <Link href="/" className="font-semibold text-brand hover:underline underline-offset-4">Campus Hub</Link>
        <p className="text-muted-foreground">
          Built for CUNY students by students · Lehman · Hunter · CCNY · Baruch · Brooklyn · Queens
        </p>
      </footer>
    </div>
  );
}
