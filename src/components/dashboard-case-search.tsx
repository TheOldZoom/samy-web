"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useTransition, type FormEvent } from "react";
import { caseQuery, maxCaseSearchLength } from "@/lib/dashboard-cases";
import { DashboardLink } from "./dashboard-link";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function DashboardCaseSearch({
  href,
  search,
}: {
  href: string;
  search: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(
      new FormData(event.currentTarget).get("q") ?? "",
    ).trim();
    startTransition(() =>
      router.push(href + caseQuery(query), { scroll: false }),
    );
  }

  return (
    <form
      className="flex flex-wrap gap-2"
      action={href}
      onSubmit={submit}
      role="search"
      aria-label="Moderation cases"
    >
      <div className="relative min-w-0 flex-1 sm:max-w-sm">
        <label className="sr-only" htmlFor="case-search">
          Case number, Discord ID, username or reason
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="case-search"
          name="q"
          type="search"
          maxLength={maxCaseSearchLength}
          autoComplete="off"
          spellCheck={false}
          defaultValue={search}
          className="pl-9 sm:text-sm"
          placeholder="Case #, ID, username or reason"
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        className="h-11"
      >
        {pending ? "Searching…" : "Search"}
      </Button>
      {search && (
        <Button asChild variant="ghost" className="h-11">
          <DashboardLink href={href} scroll={false}>
            Clear
          </DashboardLink>
        </Button>
      )}
    </form>
  );
}
