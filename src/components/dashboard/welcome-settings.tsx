"use client";

import { useSearchParams } from "next/navigation";
import { useDashboardFeatures } from "@/hooks/use-dashboard-features";
import { welcomeView, type GuildData } from "@/lib/dashboard";
import type { DashboardFeatures } from "@/lib/dashboard-features";
import { DashboardMessages } from "./messages";
import { DashboardWelcomeAnnouncement } from "./welcome-announcement";
import { DashboardWelcomeNavigation } from "./welcome-navigation";
import { DashboardRetryButton } from "./link";
import { DashboardPanel } from "./panel";
import type { Commit } from "./settings";

export function DashboardWelcomeSettings({
  data,
  initial,
  busy,
  commit,
}: {
  data: GuildData;
  initial: DashboardFeatures | null;
  busy: boolean;
  commit: Commit;
}) {
  const active = welcomeView(useSearchParams().get("view"));
  const guildId = data.guild.id;
  const features = useDashboardFeatures(guildId, initial);
  const activeModule = features.features?.modules.find(
    (module) => module.id === active,
  );
  return (
    <>
      <DashboardWelcomeNavigation guildId={guildId} active={active} />
      {active === "welcome" || active === "leave" ? (
        <DashboardMessages
          key={active}
          data={data}
          event={active}
          busy={busy}
          commit={commit}
        />
      ) : activeModule ? (
        <DashboardWelcomeAnnouncement
          key={`${active}:${activeModule.config.message}:${activeModule.config.channelId}`}
          module={activeModule}
          guild={data}
          busy={features.busy}
          save={features.save}
        />
      ) : (
        <DashboardPanel
          title="Message settings unavailable"
          description="Samy couldn’t load these settings for this server."
          actions={<DashboardRetryButton />}
        >
          <span className="sr-only">Retry to load message settings.</span>
        </DashboardPanel>
      )}
    </>
  );
}
