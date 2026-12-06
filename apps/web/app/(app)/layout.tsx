import { currentUserId } from "@project/auth";
import { SignInIcon } from "@phosphor-icons/react/ssr";
import SignOutButton from "@/components/SignOutButton";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await currentUserId();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-8 flex justify-end gap-4 text-sm">
        {userId ? (
          <>
            <a href="/feed" className="text-brand underline underline-offset-2">Feed</a>
            <a href="/profile" className="text-brand underline underline-offset-2">Profile</a>
            <SignOutButton />
          </>
        ) : (
          <a href="/auth/login" className="inline-flex items-center gap-1.5 text-brand underline underline-offset-2">
            <SignInIcon aria-hidden="true" className="size-4" />
            Sign in
          </a>
        )}
      </header>
      {children}
    </div>
  );
}
