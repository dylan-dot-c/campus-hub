import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUserId } from "@project/auth";
import { getCollege, getProfile } from "@project/domain";
import { MAX_ATTACHMENT_BYTES } from "@project/services";
import { Post } from "../posts/Post";
import { PostList, PostListSkeleton } from "../posts/PostList";

export const dynamic = "force-dynamic";

const linkClass = "text-blue-600 underline underline-offset-2";
const editLink = <a href="/profile/edit" className={linkClass}>Update information</a>;

async function ProfileDetails({ userId }: { userId: string }) {
  const profile = await getProfile(userId);
  if (!profile) return <section><h2>Profile not found</h2><p>No profile exists for your current account.</p></section>;

  const { name, description, linkedin, github, profileUrl, collegeId } = profile;
  const college = collegeId ? await getCollege(collegeId) : null;

  if (!name && !description && !linkedin && !github && !profileUrl && !college) {
    return (
      <section className="space-y-2 rounded-lg border border-neutral-300 p-4">
        <p>Your profile is empty. Add your name, college, a short bio and your links so other students know who you are.</p>
        {editLink}
      </section>
    );
  }

  return (
    <section className="space-y-3 rounded-lg border border-neutral-300 p-4">
      {/* plain <img>: avatar URLs are any HTTP(S) host, so next/image would need every host allowed */}
      {profileUrl && <img src={profileUrl} alt="Profile photo" className="h-24 w-24 rounded-full object-cover" />}
      {name && <h2 className="text-2xl font-bold">{name}</h2>}
      {college && <p className="font-medium">{college.name}</p>}
      {description && <p className="whitespace-pre-line">{description}</p>}
      {(linkedin || github) && (
        <ul className="flex gap-4">
          {linkedin && <li><a href={linkedin} rel="noopener noreferrer" className={linkClass}>LinkedIn</a></li>}
          {github && <li><a href={github} rel="noopener noreferrer" className={linkClass}>GitHub</a></li>}
        </ul>
      )}
      {editLink}
    </section>
  );
}

function ProfileDetailsSkeleton() {
  return (
    <div role="status" className="animate-pulse space-y-2 rounded-lg border border-neutral-300 p-4">
      <div className="h-5 w-1/3 rounded bg-neutral-200" />
      <div className="h-4 w-2/3 rounded bg-neutral-200" />
      <span className="sr-only">Loading profile…</span>
    </div>
  );
}

// gate before streaming starts — a redirect inside Suspense would arrive after the shell
export default async function ProfilePage() {
  const userId = await currentUserId();
  if (!userId) redirect("/auth/login");

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">Your profile</h1>
      <Suspense fallback={<ProfileDetailsSkeleton />}>
        <ProfileDetails userId={userId} />
      </Suspense>
      {/* /profile is always the signed-in student's own profile, so the form always shows */}
      <Post maxPhotoBytes={MAX_ATTACHMENT_BYTES} />
      <h2 className="text-xl font-bold">Your posts</h2>
      <Suspense fallback={<PostListSkeleton />}>
        <PostList userId={userId} />
      </Suspense>
    </main>
  );
}
