import { Suspense } from "react";
import { botGet, type Server } from "@/lib/bot";
import { getDashboardGuild, readDashboardSession } from "@/lib/dashboard-guild";
import { sectionHref, type EditorSection } from "@/lib/dashboard";
import { showcaseTopics } from "@/lib/server-showcase";
import { DashboardEditor } from "./dashboard-editor";
import { DashboardOverview } from "./dashboard-overview";
import { DashboardNotice } from "./dashboard-shell";
import { DashboardSectionLoading } from "./dashboard-skeletons";

export async function DashboardGuildPage({
  guildId,
  section,
}: {
  guildId: string;
  section: EditorSection;
}) {
  const auth = await readDashboardSession();
  const href = sectionHref(guildId, section);

  if (auth.status !== "signed-in") {
    return (
      <DashboardNotice
        title={
          auth.status === "expired"
            ? "Your Discord session expired"
            : "Server dashboard"
        }
        detail="Sign in with Discord to manage this server."
        signIn={href}
      />
    );
  }

  return (
    <Suspense fallback={<DashboardSectionLoading section={section} />}>
      <GuildSection
        guildId={guildId}
        section={section}
        href={href}
        userId={auth.session.user.id}
      />
    </Suspense>
  );
}

async function GuildSection({
  guildId,
  section,
  href,
  userId,
}: {
  guildId: string;
  section: EditorSection;
  href: string;
  userId: string;
}) {
  const [result, listings] = await Promise.all([
    getDashboardGuild(guildId, userId),
    section === "showcase" ? botGet<Server[]>("servers/popular") : null,
  ]);
  if (result.kind === "unavailable") {
    return (
      <DashboardNotice
        title={
          result.status === 403
            ? "Server access required"
            : "Server settings unavailable"
        }
        detail={result.detail}
        retry={
          result.status === 403 || result.status === 404 ? undefined : href
        }
      />
    );
  }

  if (section === "overview")
    return <DashboardOverview key={guildId} data={result.data} />;

  return (
    <DashboardEditor
      key={href}
      initial={result.data}
      section={section}
      topicSuggestions={listings ? showcaseTopics(listings.data) : []}
    />
  );
}
