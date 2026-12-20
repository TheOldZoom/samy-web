import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import {
  DashboardPageHeader,
  DashboardPanel,
} from "@/components/dashboard/panel";
import { DashboardNotice } from "@/components/dashboard/shell";
import { DiscordAvatar } from "@/components/discord/avatar";
import { AccountPreferences } from "@/components/dashboard/account-preferences";
import { Button } from "@/components/ui/button";
import { prepareWebsiteProfile, readSession } from "@/lib/auth";
import { botPrivate } from "@/lib/bot";

export const metadata: Metadata = { title: "Account settings" };

export default async function AccountSettings() {
  const auth = await readSession();
  if (auth.status !== "signed-in") {
    return (
      <DashboardNotice
        title={
          auth.status === "expired"
            ? "Your Discord session expired"
            : "Account settings"
        }
        detail="Sign in with Discord to view your account settings."
        signIn="/dashboard/settings"
      />
    );
  }

  const { user } = auth.session;
  await prepareWebsiteProfile(auth.session);
  const result = await botPrivate<{
    data: React.ComponentProps<typeof AccountPreferences>["settings"];
  }>("users/settings", {
    headers: { "X-Samy-User-Id": user.id },
  });
  const settings =
    result.status === 200 && "data" in result.body ? result.body.data : null;
  const settingsError =
    "error" in result.body ? result.body.error.message : undefined;
  return (
    <main
      id="workspace-content"
      className="site-container pb-16 pt-12 outline-none sm:pt-16"
      tabIndex={-1}
    >
      <DashboardPageHeader title="Account settings" />
      <DashboardPanel
        className="max-w-lg"
        title="Discord profile"
        description="Manage your username and avatar in Discord."
      >
        <div className="grid justify-items-start gap-4">
          <div className="flex items-center gap-3">
            <DiscordAvatar user={user} size={44} />
            <strong>{user.username}</strong>
          </div>
          <Button asChild variant="outline">
            <a href="https://discord.com/app" target="_blank" rel="noreferrer">
              Open Discord <ArrowUpRight data-icon="inline-end" />
            </a>
          </Button>
        </div>
      </DashboardPanel>
      <AccountPreferences settings={settings} error={settingsError} />
    </main>
  );
}
