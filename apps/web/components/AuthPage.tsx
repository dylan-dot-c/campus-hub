import Image from "next/image";
import Link from "next/link";
import { CheckCircleIcon } from "@phosphor-icons/react/ssr";
import { AuthForm } from "@/components/AuthForm";
import { buttonVariants } from "@/components/ui/button";

const benefits = [
  "Verified .cuny.edu student-only community",
  "Welcoming spaces for new freshmen and transfers",
  "Filterable feeds across all CUNY campuses",
];

export function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";

  return (
    <main className="grid flex-1 bg-muted/70 md:grid-cols-[2fr_3fr]">
      <aside className="hidden flex-col bg-brand px-8 py-6 text-white md:flex lg:px-10">
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-10">
          <div className="relative aspect-[2/1] overflow-hidden rounded-lg">
            <Image
              src="/landing/campus-quad.jpg"
              alt="Students spending time on a leafy campus quad"
              fill
              sizes="(min-width: 1440px) 512px, 40vw"
              className="object-cover"
            />
          </div>
          <p className="mt-6 max-w-[16ch] font-heading text-3xl leading-tight font-extrabold lg:text-4xl">
            Don't just attend. Belong.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/90 lg:text-base">
            Built by CUNY students for CUNY students. Meet classmates, join spontaneous lunches,
            and discover events at Lehman and across CUNY.
          </p>
          <ul className="mt-5 space-y-2 text-sm">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <CheckCircleIcon aria-hidden="true" weight="fill" className="mt-0.5 size-4 shrink-0 text-[#a4e879]" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <p className="mx-auto w-full max-w-lg text-xs text-white/90">
          Serving Lehman, Hunter, CCNY, Baruch, Brooklyn, Queens and all CUNY campuses
        </p>
      </aside>

      <div className="flex min-w-0 items-center justify-center px-4 py-10 sm:px-8">
        <section aria-labelledby="auth-title" className="w-full max-w-md rounded-lg border bg-card p-5 sm:p-7">
          <nav aria-label="Account access" className="mb-5 grid grid-cols-2 gap-1 rounded-full border bg-muted p-1">
            <Link
              href="/auth/signup"
              aria-current={signup ? "page" : undefined}
              className={buttonVariants({ variant: signup ? "secondary" : "ghost" })}
            >
              Sign Up
            </Link>
            <Link
              href="/auth/login"
              aria-current={!signup ? "page" : undefined}
              className={buttonVariants({ variant: signup ? "ghost" : "secondary" })}
            >
              Log In
            </Link>
          </nav>

          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h1 id="auth-title" className="text-xl font-bold md:text-2xl">{signup ? "Create your account" : "Log in"}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {signup ? "Use your official .cuny.edu email to get started." : "Welcome back to Campus Hub."}
              </p>
            </div>
            {signup && (
              <span className="rounded-full bg-success px-2.5 py-1 text-xs font-medium text-success-foreground">
                CUNY Only
              </span>
            )}
          </div>

          <AuthForm mode={mode} />

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {signup ? "Already have an account?" : "New to Campus Hub?"}{" "}
            <Link href={signup ? "/auth/login" : "/auth/signup"} className="font-medium text-brand underline underline-offset-2">
              {signup ? "Log in" : "Sign up"}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
