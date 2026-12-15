import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { DashboardGuildFrame } from "@/components/dashboard-guild-frame";
import { DashboardGuildLoading } from "@/components/dashboard-skeletons";
import { getDashboardGuild, readDashboardSession } from "@/lib/dashboard-guild";

type Props = { children: ReactNode; params: Promise<{ guildId: string }> };

async function GuildLayoutContent({
  children,
  guildId,
  userId,
}: {
  children: ReactNode;
  guildId: string;
  userId: string;
}) {
  const result = await getDashboardGuild(guildId, userId);
  if (result.kind !== "ready") return children;

  return (
    <DashboardGuildFrame guild={result.data.guild}>
      {children}
    </DashboardGuildFrame>
  );
}

export default async function GuildLayout({ children, params }: Props) {
  const { guildId } = await params;
  if (!/^\d{15,22}$/.test(guildId)) notFound();
  const auth = await readDashboardSession();
  if (auth.status !== "signed-in") return children;

  return (
    <Suspense fallback={<DashboardGuildLoading />}>
      <GuildLayoutContent guildId={guildId} userId={auth.session.user.id}>
        {children}
      </GuildLayoutContent>
    </Suspense>
  );
}
