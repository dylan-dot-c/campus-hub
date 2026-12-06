"use client"; // Next.js requires error.tsx to be a client component

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function FeedError({ reset }: { reset: () => void }) {
  const router = useRouter();

  function retry() {
    // refresh() asks the server for the list again; reset() clears this card.
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <main className="xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-5">
      <Card>
        <CardContent className="space-y-3">
          <h1 role="alert" className="text-xl text-secondary md:text-2xl">Couldn&apos;t load the feed.</h1>
          <Button type="button" variant="outline" onClick={retry}>Retry</Button>
        </CardContent>
      </Card>
    </main>
  );
}
