import { redirect } from "next/navigation";
import { currentUserId } from "@project/auth";

export const dynamic = "force-dynamic";

// Placeholder until the profile view page has a spec; editing lives at /profile/edit.
export default async function ProfilePage() {
  const userId = await currentUserId();
  if (!userId) redirect("/login");

  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-bold">Your profile</h1>
      <p>Your profile page is coming soon.</p>
      <a href="/profile/edit" className="text-blue-600 underline underline-offset-2">
        Edit profile
      </a>
    </main>
  );
}
