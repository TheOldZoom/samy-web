import { notFound } from "next/navigation";
import { DashboardGuildPage } from "@/components/dashboard/guild-page";
import {
  sections,
  welcomeSettingsHref,
  welcomeView,
  type GuildSection as GuildSectionName,
} from "@/lib/dashboard";

export default async function GuildSection({
  params,
  searchParams,
}: {
  params: Promise<{ guildId: string; section: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { guildId, section } = await params;
  if (
    section === "overview" ||
    section === "cases" ||
    !Object.hasOwn(sections, section)
  )
    notFound();
  const view =
    section === "welcome-leave" ? (await searchParams).view : undefined;
  return (
    <DashboardGuildPage
      guildId={guildId}
      section={section as GuildSectionName}
      signInPath={
        typeof view === "string"
          ? welcomeSettingsHref(guildId, welcomeView(view))
          : undefined
      }
    />
  );
}
