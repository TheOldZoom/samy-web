import { Suspense } from "react";
import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { BuilderEditor } from "@/components/builder/editor";
import { BuilderSkeleton } from "@/components/layout/page-skeletons";
import { getGuilds, getSession, type Session } from "@/lib/auth";

export const metadata: Metadata = { title: "Message builder" };

export default async function Builder({
  searchParams,
}: {
  searchParams: Promise<{ guild?: string }>;
}) {
  const [session, { guild }] = await Promise.all([getSession(), searchParams]);

  return (
    <main className="site-container">
      <PageIntro title="Message Builder">
        Compose visually or paste a Samy script. Preview as you edit, then copy
        your script or publish to a channel you manage.
      </PageIntro>
      {session ? (
        <Suspense fallback={<BuilderSkeleton />}>
          <BuilderWithServers session={session} selected={guild} />
        </Suspense>
      ) : (
        <BuilderEditor guilds={[]} selected={guild} />
      )}
    </main>
  );
}

async function BuilderWithServers({
  session,
  selected,
}: {
  session: Session;
  selected?: string;
}) {
  const guilds = await getGuilds(session);
  return (
    <BuilderEditor
      guilds={guilds.map(({ id, name }) => ({ id, name }))}
      selected={selected}
    />
  );
}
