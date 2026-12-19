"use client";

import { Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { showcaseHref } from "@/lib/server-showcase";
import { Button } from "../ui/button";

export function ShowcaseShuffle({
  q,
  tag,
  active,
}: {
  q: string;
  tag: string;
  active: boolean;
}) {
  const router = useRouter();
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      aria-pressed={active}
      onClick={() =>
        router.push(
          showcaseHref({
            q,
            tag,
            sort: "shuffle",
            seed: Math.floor(Math.random() * 0xffffffff) + 1,
          }),
        )
      }
    >
      <Shuffle data-icon="inline-start" /> Shuffle
    </Button>
  );
}
