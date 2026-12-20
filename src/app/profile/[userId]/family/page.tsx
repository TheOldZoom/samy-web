import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { botPrivate } from "@/lib/bot";
import type { WebsiteFamily } from "@/lib/profile";
import { FamilyTree } from "./family-tree";

export const metadata: Metadata = {
  title: "Family tree",
  robots: { index: false, follow: false },
};

export default async function FamilyPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  if (!/^\d{15,22}$/.test(userId)) notFound();

  const response = await botPrivate<{ data: WebsiteFamily }>(
    `users/profile/${userId}/family`,
  );

  if (response.status === 404) notFound();
  if (response.status !== 200 || !("data" in response.body)) {
    return (
      <main className="site-container py-16">
        <h1 className="text-2xl font-semibold">
          Family tree temporarily unavailable
        </h1>
        <p className="mt-2 text-muted-foreground">
          Reload the page to try again.
        </p>
      </main>
    );
  }

  const tree = response.body.data;
  const owner = tree.members.find((member) => member.id === tree.rootId);
  if (!owner) notFound();

  return (
    <main className="mx-auto w-full px-4 pb-16 pt-6 sm:px-10 sm:pt-12">
      <header className="mb-5 grid gap-3 sm:grid-cols-[minmax(8rem,1fr)_minmax(0,3fr)_minmax(8rem,1fr)] sm:items-center">
        <Link
          href={`/profile/${userId}`}
          className="site-link inline-flex w-fit items-center gap-2 text-sm"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to profile
        </Link>
        <h1 className="break-words text-3xl font-bold tracking-tight sm:text-center sm:text-4xl">
          {owner.displayName}&apos;s family tree
        </h1>
      </header>

      {tree.edges.length === 0 ? (
        <p className="panel p-5 text-muted-foreground">
          No family relationships have been recorded for this profile.
        </p>
      ) : (
        <FamilyTree tree={tree} />
      )}
    </main>
  );
}
