"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/button";

export default function SignOutButton() {
  const router = useRouter();

  async function signOut() {
    await fetch("/api/sessions", { method: "DELETE" });
    router.push("/auth/login");
    router.refresh();
  }

  return (
    <Button type="button" variant={"destructive"} onClick={signOut}>
      Sign out
    </Button>
  );
}
