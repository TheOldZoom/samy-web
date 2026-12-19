import { DashboardGuildPage } from "@/components/dashboard/guild-page";

export default async function GuildOverview({
  params,
}: {
  params: Promise<{ guildId: string }>;
}) {
  return (
    <DashboardGuildPage guildId={(await params).guildId} section="overview" />
  );
}
