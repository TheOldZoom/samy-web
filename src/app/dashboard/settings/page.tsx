import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { DashboardNotice } from "@/components/dashboard-shell";
import { DiscordAvatar } from "@/components/discord-avatar";
import { AccountTimezoneSettings } from "@/components/account-timezone-settings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { readSession } from "@/lib/auth";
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
  const timezoneResult = await botPrivate<{
    data: {
      timezone: string | null;
      timeZones: Array<{ id: string; label: string }>;
    };
  }>("users/settings", {
    headers: { "X-Samy-User-Id": user.id },
  });
  const timezoneSettings =
    timezoneResult.status === 200 && "data" in timezoneResult.body
      ? timezoneResult.body.data
      : null;
  const timezoneError =
    "error" in timezoneResult.body
      ? timezoneResult.body.error.message
      : undefined;
  return (
    <main
      id="workspace-content"
      className="site-container pb-16 pt-12 outline-none sm:pt-16"
      tabIndex={-1}
    >
      <h1 className="mb-6 text-4xl font-bold tracking-[-.05em]">
        Account settings
      </h1>
      <Card className="max-w-lg border-border shadow-[var(--panel-shadow)]">
        <CardHeader>
          <CardTitle>
            <h2>Discord profile</h2>
          </CardTitle>
          <CardDescription>
            Manage your username and avatar in Discord.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid justify-items-start gap-4">
          <div className="flex items-center gap-3">
            <DiscordAvatar user={user} size={44} />
            <strong>{user.username}</strong>
          </div>
          <Button asChild variant="outline">
            <a href="https://discord.com/app" target="_blank" rel="noreferrer">
              Open Discord <ArrowUpRight data-icon="inline-end" />
            </a>
          </Button>
        </CardContent>
      </Card>
      <AccountTimezoneSettings
        settings={timezoneSettings}
        error={timezoneError}
      />
    </main>
  );
}
