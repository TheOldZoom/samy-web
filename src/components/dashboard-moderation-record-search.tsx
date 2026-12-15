"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useTransition, type FormEvent } from "react";
import {
  maxModerationSearchLength,
  moderationRecordHref,
  type ModerationRecordKind,
} from "@/lib/dashboard-moderation-records";
import { DashboardLink } from "./dashboard-link";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function DashboardModerationRecordSearch({
  guildId,
  kind,
  search,
}: {
  guildId: string;
  kind: ModerationRecordKind;
  search: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const baseHref = moderationRecordHref(guildId, kind);
  const label = kind === "notes" ? "Member notes" : "Warnings";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "")
      .trim()
      .slice(0, maxModerationSearchLength);
    startTransition(() =>
      router.push(moderationRecordHref(guildId, kind, query), {
        scroll: false,
      }),
    );
  }

  return (
    <form
      className="flex flex-wrap gap-2"
      action={baseHref}
      onSubmit={submit}
      role="search"
      aria-label={`Search ${label.toLowerCase()}`}
    >
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <label className="sr-only" htmlFor={`${kind}-search`}>
          Discord ID or record text
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id={`${kind}-search`}
          name="q"
          type="search"
          maxLength={maxModerationSearchLength}
          autoComplete="off"
          spellCheck={false}
          defaultValue={search}
          className="pl-9 sm:text-sm"
          placeholder="Discord ID or record text"
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        className="h-11"
      >
        {pending ? "Searching..." : "Search"}
      </Button>
      {search && (
        <Button asChild variant="ghost" className="h-11">
          <DashboardLink href={baseHref} scroll={false}>
            Clear
          </DashboardLink>
        </Button>
      )}
    </form>
  );
}
