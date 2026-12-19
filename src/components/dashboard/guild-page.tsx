import type { AutoModData } from "@/lib/dashboard-automod";
import { DashboardAutoMod } from "./automod";
import { Suspense } from "react";
import { botGet, botPrivate, type Server } from "@/lib/bot";
import { getDashboardGuild, readDashboardSession } from "@/lib/dashboard-guild";
import {
  isFeatureSection,
  sectionHref,
  type GuildSection as GuildSectionName,
} from "@/lib/dashboard";
import { showcaseTopics } from "@/lib/server-showcase";
import type { DashboardFeatures } from "@/lib/dashboard-features";
import { DashboardFeatureManager } from "./feature-manager";
import { DashboardEditor } from "./editor";
import { DashboardOverview } from "./overview";
import { DashboardNotice } from "./shell";
import { DashboardSectionLoading } from "./skeletons";

export async function DashboardGuildPage({
  guildId,
  section,
  signInPath,
}: {
  guildId: string;
  section: GuildSectionName;
  signInPath?: string;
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
        signIn={signInPath ?? href}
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
  section: GuildSectionName;
  href: string;
  userId: string;
}) {
  const [result, listings, features, automod] = await Promise.all([
    getDashboardGuild(guildId, userId),
    section === "showcase" ? botGet<Server[]>("servers/popular") : null,
    isFeatureSection(section) || section === "welcome-leave"
      ? botPrivate<{ data: DashboardFeatures }>(`guilds/${guildId}/features`, {
          headers: { "X-Samy-User-Id": userId },
        })
      : null,
    section === "automod"
      ? botPrivate<{ data: AutoModData }>(`guilds/${guildId}/automod`, {
          headers: { "X-Samy-User-Id": userId },
        })
      : null,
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

  if (section === "automod") {
    if (!automod || automod.status !== 200 || !("data" in automod.body))
      return <DashboardNotice
        title="AutoMod settings unavailable"
        detail={automod && "error" in automod.body ? automod.body.error.message : "Try again in a moment."}
        retry={href}
      />;
    return <DashboardAutoMod key={guildId} guild={result.data} initial={automod.body.data} />;
  }

  if (isFeatureSection(section)) {
    if (!features || features.status !== 200 || !("data" in features.body))
      return (
        <DashboardNotice
          title="Feature settings unavailable"
          detail={
            features && "error" in features.body
              ? features.body.error.message
              : "Try again in a moment."
          }
          retry={href}
        />
      );
    return (
      <DashboardFeatureManager
        key={href}
        guild={result.data}
        initial={features.body.data}
        section={section}
      />
    );
  }

  return (
    <DashboardEditor
      key={href}
      initial={result.data}
      initialFeatures={
        features && "data" in features.body ? features.body.data : null
      }
      section={section}
      topicSuggestions={listings ? showcaseTopics(listings.data) : []}
    />
  );
}
