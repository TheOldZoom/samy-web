import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ArrowLeft } from "lucide-react";
import { ServerListingCard } from "@/components/showcase/listing-card";
import { Button } from "@/components/ui/button";
import { botGet, type Server } from "@/lib/bot";

type Props = { params: Promise<{ guildId: string }> };

const getListing = cache(async (guildId: string) => {
  if (!/^\d{15,22}$/.test(guildId)) notFound();
  const listing = await botGet<Server>(`servers/${guildId}`, true);
  if (!listing?.data) notFound();
  return { listing: listing.data, renderedAt: Date.now() };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { listing } = await getListing((await params).guildId);
  return { title: listing.name, description: listing.description ?? undefined };
}

export default async function ServerListing({ params }: Props) {
  const { listing, renderedAt } = await getListing((await params).guildId);
  return (
    <main className="site-container reading-page grid gap-5 pt-8 pb-14">
      <Button asChild size="sm" variant="ghost" className="w-fit">
        <Link href="/servers">
          <ArrowLeft data-icon="inline-start" /> All servers
        </Link>
      </Button>
      <ServerListingCard
        server={listing}
        detail
        filter={{}}
        renderedAt={renderedAt}
      />
    </main>
  );
}
