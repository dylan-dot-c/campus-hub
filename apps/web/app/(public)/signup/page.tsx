import Link from "next/link";
import { SignupForm } from "./SignupForm";

export default function SignupPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Create your account</h1>
      <SignupForm />
      <p className="text-sm text-muted-foreground md:hidden">
        Already have an account?{" "}
        <Link href="/login" className="text-brand underline underline-offset-2">
          Log in
        </Link>
      </p>
    </main>
  );
}
