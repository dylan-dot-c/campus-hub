import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PencilSimpleIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { currentUserId } from "@project/auth";
import { getCollege, getPublicProfile } from "@project/domain";
import { buttonVariants } from "@/components/ui/button";
import { PostList, PostListSkeleton } from "../../posts/PostList";

export const dynamic = "force-dynamic";

const linkClass = "text-brand underline underline-offset-2";
type PageProps = { params: Promise<{ id: string }> };

async function ProfileDetails({
  userId,
  owner,
}: {
  userId: string;
  owner: boolean;
}) {
  const profile = await getPublicProfile(userId);
  if (!profile) {
    return (
      <main className="rounded-lg border bg-card p-5">
        <h1 className="text-2xl font-bold">Profile not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">No profile exists for this account.</p>
      </main>
    );
  }

  const { name, description, linkedin, github, profileUrl, collegeId } = profile;
  const college = collegeId ? await getCollege(collegeId) : null;
  const empty =
    !name && !description && !linkedin && !github && !profileUrl && !college;

  return (
    <main className="space-y-5">
    <section
      aria-labelledby="profile-title"
      className="overflow-hidden rounded-lg border bg-card"
    >
      <div className="relative h-28 bg-brand sm:h-40">
        <Image
          src="/landing/campus-quad.jpg"
          alt=""
          fill
          sizes="(min-width: 1280px) 990px, (min-width: 768px) 75vw, 100vw"
          className="object-cover object-[center_42%]"
        />
      </div>
      <div className="px-4 pb-5 sm:px-6 sm:pb-6">
        <div className="relative -mt-9 mb-3 flex items-end justify-between gap-3 sm:-mt-11">
          <div className="grid size-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-full border-4 border-card bg-accent text-accent-foreground sm:size-[5.5rem]">
            {profileUrl ? (
              <img
                src={profileUrl}
                alt="Profile photo"
                className="size-full object-cover"
              />
            ) : (
              <UserIcon
                aria-hidden="true"
                className="size-8"
                weight="duotone"
              />
            )}
          </div>
          {owner && (
            <Link
              href="/profile/edit"
              className={buttonVariants({
                variant: "outline",
                className: "mb-0.5",
              })}
            >
              <PencilSimpleIcon aria-hidden="true" />
              Edit Profile
            </Link>
          )}
        </div>
        <h1
          id="profile-title"
          className="text-2xl font-bold break-words text-secondary sm:text-3xl"
        >
          {name || (owner ? "Your profile" : "CUNY student")}
        </h1>
        {college && <p className="mt-1 text-sm text-muted-foreground">{college.name}</p>}
        {empty && owner && (
          <p className="mt-3 text-sm text-muted-foreground">
            Your profile is empty. Add your name, college, a short bio, and
            your links.
          </p>
        )}
        {description && (
          <p className="mt-3 text-sm leading-relaxed wrap-anywhere whitespace-pre-line">
            {description}
          </p>
        )}
        {(linkedin || github) && (
          <ul className="mt-3 flex flex-wrap gap-4 text-sm">
            {linkedin && (
              <li>
                <a
                  href={linkedin}
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  LinkedIn
                </a>
              </li>
            )}
            {github && (
              <li>
                <a
                  href={github}
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  GitHub
                </a>
              </li>
            )}
          </ul>
        )}
      </div>
    </section>
    <section
      aria-labelledby="profile-posts-title"
      className="rounded-lg border bg-card p-4 sm:p-6"
    >
      <h2
        id="profile-posts-title"
        className="mb-4 border-b pb-3 text-lg text-secondary"
      >
        {owner ? "My Posts" : "Posts"}
      </h2>
      <Suspense fallback={<PostListSkeleton />}>
        <PostList userId={userId} owner={owner} />
      </Suspense>
    </section>
    </main>
  );
}

function ProfileDetailsSkeleton() {
  return (
    <div className="space-y-5">
      <div role="status" className="overflow-hidden rounded-lg border bg-card">
        <div
          aria-hidden="true"
          className="h-28 animate-pulse bg-muted sm:h-40"
        />
        <div aria-hidden="true" className="animate-pulse space-y-3 p-5">
          <div className="h-6 w-1/3 rounded bg-muted" />
          <div className="h-4 w-2/3 rounded bg-muted" />
        </div>
        <span className="sr-only">Loading profile…</span>
      </div>
      <PostListSkeleton />
    </div>
  );
}

export default async function ProfilePage({ params }: PageProps) {
  const [userId, { id: profileId }] = await Promise.all([currentUserId(), params]);
  if (!userId) redirect("/auth/login");
  const owner = userId === profileId;

  return (
    <Suspense fallback={<ProfileDetailsSkeleton />}>
      <ProfileDetails userId={profileId} owner={owner} />
    </Suspense>
  );
}
