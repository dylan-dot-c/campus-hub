import { currentUserId } from "@project/auth";
import { getProfileAvatar } from "@project/domain";
import { MAX_ATTACHMENT_BYTES } from "@project/services";
import { ChatsCircleIcon, PlusIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { AppNavigation } from "@/components/AppNavigation";
import { AccountMenu } from "@/components/AccountMenu";
import { buttonVariants } from "@/components/ui/button";
import { PostComposer, PostComposerTrigger } from "./posts/PostComposer";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userId = await currentUserId();
  const profileAvatar = userId ? await getProfileAvatar(userId) : null;

  const shell = (
    <div className="min-h-dvh bg-muted/70">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <Link
            href="/feed"
            className="inline-flex items-center gap-2 font-heading font-bold text-brand sm:text-lg"
          >
            <span className="grid size-8 place-items-center rounded-md bg-brand text-white">
              <ChatsCircleIcon
                aria-hidden="true"
                className="size-5"
                weight="fill"
              />
            </span>
            Campus Hub
          </Link>
          <div className="flex items-center gap-2">
            {userId ? (
              <>
                <PostComposerTrigger id="create-post-trigger" label="Create Post" className="max-md:size-8 max-md:p-0">
                  <PlusIcon aria-hidden="true" weight="bold" />
                  <span className="hidden md:block">Create Post</span>
                </PostComposerTrigger>
                <AccountMenu
                  userId={userId}
                  profileUrl={profileAvatar?.profileUrl ?? null}
                />
              </>
            ) : (
              <Link
                href="/auth/login"
                className={buttonVariants({ variant: "outline" })}
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>
      <div
        className={
          userId
            ? "mx-auto max-w-7xl gap-5 px-4 pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 md:grid md:grid-cols-[11rem_minmax(0,1fr)] md:pb-8 lg:grid-cols-[14rem_minmax(0,1fr)]"
            : "mx-auto max-w-7xl px-4 py-5 sm:px-6"
        }
      >
        {userId && (
          <div>
            <AppNavigation userId={userId} />
          </div>
        )}
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );

  return userId ? <PostComposer maxPhotoBytes={MAX_ATTACHMENT_BYTES}>{shell}</PostComposer> : shell;
}
