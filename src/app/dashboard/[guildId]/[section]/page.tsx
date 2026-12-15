import { notFound } from "next/navigation";
import { DashboardGuildPage } from "@/components/dashboard-guild-page";
import { sections, type EditorSection } from "@/lib/dashboard";

export default async function GuildSection({
  params,
}: {
  params: Promise<{ guildId: string; section: string }>;
}) {
  const { guildId, section } = await params;
  if (
    section === "overview" ||
    section === "cases" ||
    !Object.hasOwn(sections, section)
  )
    notFound();
  return (
    <DashboardGuildPage guildId={guildId} section={section as EditorSection} />
  );
}
