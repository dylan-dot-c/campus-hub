import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/ssr";
import { currentUserId } from "@project/auth";
import { getProfile, listColleges } from "@project/domain";
import ProfileForm from "@/components/ProfileForm";
import { Card, CardContent } from "@/components/ui/card";
import Loading from "./loading";

export const dynamic = "force-dynamic";

async function ProfileEditor({ userId }: { userId: string }) {
  const [profile, colleges] = await Promise.all([getProfile(userId), listColleges()]);
  if (!profile) {
    return (
      <Card>
        <CardContent className="space-y-2">
          <h2 className="text-lg font-semibold">Profile not found</h2>
          <p className="text-muted-foreground">No profile exists for your current account.</p>
          <Link href="/auth/signup" className="text-brand underline underline-offset-2">Create an account</Link>
        </CardContent>
      </Card>
    );
  }
  const { name, description, linkedin, github, profileUrl, collegeId } = profile;
  return <ProfileForm initialValues={{ name, description, linkedin, github, profileUrl, collegeId }} colleges={colleges} profileHref={`/profile/${userId}`} />;
}

// gate before streaming starts — a redirect inside Suspense would arrive after the shell
export default async function Page() {
  const userId = await currentUserId();
  if (!userId) redirect("/auth/login");
  return (
    <main className="mx-auto max-w-3xl space-y-5">
      <header className="space-y-2">
        <Link href={`/profile/${userId}`} className="inline-flex items-center gap-2 text-sm font-medium text-brand underline-offset-4 hover:underline">
          <ArrowLeftIcon aria-hidden="true" className="size-4" />
          Back to Profile
        </Link>
        <h1 className="text-secondary">Edit Profile</h1>
      </header>
      <Suspense fallback={<Loading />}><ProfileEditor userId={userId} /></Suspense>
    </main>
  );
}
