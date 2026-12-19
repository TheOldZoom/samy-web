import { Suspense } from "react";
import type { Metadata } from "next";
import { botGet, type Command } from "@/lib/bot";
import { CommandList } from "@/components/commands/list";
import { CommandsSkeleton } from "@/components/layout/page-skeletons";

export const metadata: Metadata = { title: "Commands" };

export default async function Commands({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q) ?? "";
  return (
    <main className="site-container pb-16">
      <Suspense key={query} fallback={<CommandsSkeleton />}>
        <LiveCommands query={query} />
      </Suspense>
    </main>
  );
}

async function LiveCommands({ query }: { query: string }) {
  const result = await botGet<Command[]>("commands");
  const commands = Array.isArray(result?.data) ? result.data : null;
  return (
    <CommandList
      commands={commands ?? []}
      initialQuery={query}
      unavailable={commands === null}
    />
  );
}
