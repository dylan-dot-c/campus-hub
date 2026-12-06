import Link from "next/link";
import { ChatsCircleIcon } from "@phosphor-icons/react/ssr";
import { buttonVariants } from "@/components/ui/button";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-card">
        <nav
          aria-label="Main navigation"
          className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-x-4 px-5 py-3 md:grid-cols-[1fr_auto_1fr] md:px-8"
        >
          <Link href="/" className="inline-flex w-fit items-center gap-2 font-heading text-base font-bold text-brand sm:text-lg">
            <span className="grid size-8 place-items-center rounded-md bg-brand text-white sm:size-9">
              <ChatsCircleIcon aria-hidden="true" className="size-5" weight="fill" />
            </span>
            Campus Hub
          </Link>
          <div className="hidden items-center justify-center gap-5 text-sm font-medium text-secondary md:flex">
            <Link href="/#features" className="hover:underline underline-offset-4">Features</Link>
            <Link href="/#campuses" className="hover:underline underline-offset-4">CUNY Campuses</Link>
            <Link href="/auth/login" className="hover:underline underline-offset-4">Log In</Link>
          </div>
          <Link href="/auth/signup" className={buttonVariants({ size: "lg", className: "justify-self-end" })}>
            Get Started
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
