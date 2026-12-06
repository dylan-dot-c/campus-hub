"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl">
      <Card>
        <CardContent className="space-y-3">
          <div role="alert" className="space-y-1">
            <h1 className="text-xl font-bold md:text-2xl">Could not load your profile</h1>
            <p className="text-muted-foreground">Try loading it again.</p>
          </div>
          <Button type="button" variant="outline" onClick={reset}>Retry</Button>
        </CardContent>
      </Card>
    </main>
  );
}
