"use client";

import Link from "next/link";
import { CircleAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="site-container py-16 sm:py-24">
      <div className="panel mx-auto grid max-w-xl justify-items-center gap-4 p-7 text-center sm:p-10">
        <CircleAlert aria-hidden className="size-6 text-warning" />
        <h1 className="text-3xl tracking-tight">This page couldn’t load</h1>
        <p role="alert" className="text-muted-foreground">
          Try loading it again in a moment.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={reset}>
            <RotateCcw data-icon="inline-start" /> Try again
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Go home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
