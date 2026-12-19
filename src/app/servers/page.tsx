import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { ServersSkeleton } from "@/components/layout/page-skeletons";
import { SamyLogo } from "@/components/layout/samy-logo";
import { ServerShowcase } from "@/components/showcase/server-showcase";
import { Button } from "@/components/ui/button";
import { botGet, type Server } from "@/lib/bot";
import { showcaseJoinMessage } from "@/lib/server-showcase";

export const metadata: Metadata = { title: "Servers" };

export default function Servers({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="site-container pb-12">
      <PageIntro title="Server showcase">
        Meet Discord communities that have chosen to share their server on
        Samy’s site.
      </PageIntro>
      <Suspense fallback={<ServersSkeleton />}>
        <LiveShowcase searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LiveShowcase({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [result, query] = await Promise.all([
    botGet<Server[]>("servers/popular", true),
    searchParams,
  ]);
  if (result?.data.length)
    return (
      <ServerShowcase
        servers={result.data}
        query={query}
        renderedAt={Date.parse(result.updatedAt)}
      />
    );
  const joinMessage = showcaseJoinMessage(query.join);

  return (
    <div className="panel mx-auto grid max-w-xl justify-items-center gap-3 p-6 text-center">
      {joinMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {joinMessage}
        </p>
      )}
      <SamyLogo size={64} />
      <h2 className="text-lg">
        {result
          ? "No public servers yet"
          : "The showcase is temporarily unavailable"}
      </h2>
      <p className="text-sm text-muted-foreground">
        {result
          ? "Open Showcase in your server dashboard to create a listing."
          : "Try loading the showcase again in a moment."}
      </p>
      {result && (
        <Button asChild>
          <Link href="/dashboard">Open Dashboard</Link>
        </Button>
      )}
    </div>
  );
}
